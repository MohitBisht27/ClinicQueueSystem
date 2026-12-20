import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors, queues, tokens } from "../drizzle/schema.js";
import type {
  AnalyticsRange,
  ClinicAnalyticsReport,
  DailyAnalyticsPoint,
  DoctorAnalyticsRow,
  PeakHourPoint,
} from "../types/index.js";
import { buildCsvDocument } from "../utils/csv.js";
import { todayInClinicTimezone } from "../utils/data.js";

const CLINIC_TIMEZONE = "Asia/Kolkata" as const;

const RANGE_DAY_COUNTS: Record<AnalyticsRange, number> = {
  today: 1,
  "7d": 7,
  "30d": 30,
};

const toRoundedOneDecimal = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined) {
    return null;
  }
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  return Math.round(num * 10) / 10;
};

const toPercentage = (part: number, total: number): number => {
  if (total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
};

const shiftIsoDate = (isoDate: string, deltaDays: number): string => {
  const parts = isoDate.split("-").map(Number);
  const year = parts[0] ?? 1970;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return utc.toISOString().slice(0, 10);
};

const buildIsoDateSeries = (startDate: string, dayCount: number): string[] =>
  Array.from({ length: dayCount }, (_, index) => shiftIsoDate(startDate, index));

const formatHourLabel = (hour: number): string =>
  `${String(hour).padStart(2, "0")}:00`;

const resolveAnalyticsDateWindow = (
  range: AnalyticsRange,
  referenceDate: string = todayInClinicTimezone(),
): { startDate: string; endDate: string; dates: string[] } => {
  const dayCount = RANGE_DAY_COUNTS[range];
  const startDate = shiftIsoDate(referenceDate, -(dayCount - 1));
  return {
    startDate,
    endDate: referenceDate,
    dates: buildIsoDateSeries(startDate, dayCount),
  };
};

const getClinicAnalytics = async (
  clinicId: number,
  range: AnalyticsRange,
): Promise<ClinicAnalyticsReport> => {
  const { startDate, endDate, dates } = resolveAnalyticsDateWindow(range);

  const dateFilter = and(
    eq(queues.clinicId, clinicId),
    gte(queues.queueDate, startDate),
    lte(queues.queueDate, endDate),
  );

  const [summaryRow] = await db
    .select({
      totalTokens: sql<number>`count(${tokens.id})::int`,
      completedCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'done')::int`,
      waitingCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'waiting')::int`,
      calledCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'called')::int`,
      skippedCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'skipped')::int`,
      cancelledCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'cancelled')::int`,
      noShowCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'no_show')::int`,
      walkInCount: sql<number>`count(${tokens.id}) filter (where ${tokens.source} = 'walk_in')::int`,
      appointmentCount: sql<number>`count(${tokens.id}) filter (where ${tokens.source} = 'appointment')::int`,
      priorityCount: sql<number>`count(${tokens.id}) filter (where ${tokens.isPriority} = true)::int`,
      avgWaitMinutes: sql<string | null>`avg(extract(epoch from (${tokens.calledAt} - ${tokens.createdAt})) / 60.0) filter (where ${tokens.calledAt} is not null and ${tokens.calledAt} >= ${tokens.createdAt})`,
      avgConsultationMinutes: sql<string | null>`avg(extract(epoch from (${tokens.completedAt} - ${tokens.calledAt})) / 60.0) filter (where ${tokens.calledAt} is not null and ${tokens.completedAt} is not null and ${tokens.completedAt} >= ${tokens.calledAt})`,
    })
    .from(queues)
    .innerJoin(tokens, eq(tokens.queueId, queues.id))
    .where(dateFilter);

  const dailyRows = await db
    .select({
      date: queues.queueDate,
      total: sql<number>`count(${tokens.id})::int`,
      completed: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'done')::int`,
      cancelledOrNoShow: sql<number>`count(${tokens.id}) filter (where ${tokens.status} in ('no_show', 'cancelled'))::int`,
      active: sql<number>`count(${tokens.id}) filter (where ${tokens.status} in ('waiting', 'called'))::int`,
      avgWaitMinutes: sql<string | null>`avg(extract(epoch from (${tokens.calledAt} - ${tokens.createdAt})) / 60.0) filter (where ${tokens.calledAt} is not null and ${tokens.calledAt} >= ${tokens.createdAt})`,
    })
    .from(queues)
    .innerJoin(tokens, eq(tokens.queueId, queues.id))
    .where(dateFilter)
    .groupBy(queues.queueDate)
    .orderBy(asc(queues.queueDate));

  const dailyByDate = new Map(dailyRows.map((row) => [row.date, row]));
  const daily: DailyAnalyticsPoint[] = dates.map((date) => {
    const existing = dailyByDate.get(date);
    return {
      date,
      total: existing?.total ?? 0,
      completed: existing?.completed ?? 0,
      cancelledOrNoShow: existing?.cancelledOrNoShow ?? 0,
      active: existing?.active ?? 0,
      avgWaitMinutes: toRoundedOneDecimal(existing?.avgWaitMinutes),
    };
  });

  const hourExpr = sql<number>`extract(hour from (${tokens.createdAt} at time zone 'Asia/Kolkata'))::int`;
  const hourlyRows = await db
    .select({
      hour: hourExpr,
      count: sql<number>`count(${tokens.id})::int`,
    })
    .from(queues)
    .innerJoin(tokens, eq(tokens.queueId, queues.id))
    .where(dateFilter)
    .groupBy(hourExpr)
    .orderBy(asc(hourExpr));

  const countByHour = new Map(hourlyRows.map((row) => [row.hour, row.count]));
  const peakHours: PeakHourPoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    count: countByHour.get(hour) ?? 0,
  }));

  const topPeak = peakHours.reduce<PeakHourPoint | null>((best, current) => {
    if (current.count === 0) {
      return best;
    }
    if (!best || current.count > best.count) {
      return current;
    }
    return best;
  }, null);

  const doctorRowsRaw = await db
    .select({
      doctorId: doctors.id,
      doctorName: doctors.name,
      specialization: doctors.specialization,
      queuesOpened: sql<number>`count(distinct ${queues.id})::int`,
      totalTokens: sql<number>`count(${tokens.id})::int`,
      completedCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'done')::int`,
      noShowCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'no_show')::int`,
      cancelledCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} = 'cancelled')::int`,
      waitingCount: sql<number>`count(${tokens.id}) filter (where ${tokens.status} in ('waiting', 'called'))::int`,
      avgWaitMinutes: sql<string | null>`avg(extract(epoch from (${tokens.calledAt} - ${tokens.createdAt})) / 60.0) filter (where ${tokens.calledAt} is not null and ${tokens.calledAt} >= ${tokens.createdAt})`,
      avgConsultationMinutes: sql<string | null>`avg(extract(epoch from (${tokens.completedAt} - ${tokens.calledAt})) / 60.0) filter (where ${tokens.calledAt} is not null and ${tokens.completedAt} is not null and ${tokens.completedAt} >= ${tokens.calledAt})`,
    })
    .from(doctors)
    .leftJoin(
      queues,
      and(
        eq(queues.doctorId, doctors.id),
        eq(queues.clinicId, clinicId),
        gte(queues.queueDate, startDate),
        lte(queues.queueDate, endDate),
      ),
    )
    .leftJoin(tokens, eq(tokens.queueId, queues.id))
    .where(eq(doctors.clinicId, clinicId))
    .groupBy(doctors.id, doctors.name, doctors.specialization)
    .orderBy(
      sql`count(${tokens.id}) desc`,
      asc(doctors.name),
    );

  const doctorBreakdown: DoctorAnalyticsRow[] = doctorRowsRaw.map((row) => ({
    doctorId: row.doctorId,
    doctorName: row.doctorName,
    specialization: row.specialization,
    queuesOpened: row.queuesOpened,
    totalTokens: row.totalTokens,
    completedCount: row.completedCount,
    noShowCount: row.noShowCount,
    cancelledCount: row.cancelledCount,
    waitingCount: row.waitingCount,
    noShowRate: toPercentage(row.noShowCount, row.totalTokens),
    avgWaitMinutes: toRoundedOneDecimal(row.avgWaitMinutes),
    avgConsultationMinutes: toRoundedOneDecimal(row.avgConsultationMinutes),
  }));

  const totalTokens = summaryRow?.totalTokens ?? 0;
  const completedCount = summaryRow?.completedCount ?? 0;
  const noShowCount = summaryRow?.noShowCount ?? 0;

  return {
    range,
    startDate,
    endDate,
    timezone: CLINIC_TIMEZONE,
    summary: {
      totalTokens,
      completedCount,
      waitingCount: summaryRow?.waitingCount ?? 0,
      calledCount: summaryRow?.calledCount ?? 0,
      skippedCount: summaryRow?.skippedCount ?? 0,
      cancelledCount: summaryRow?.cancelledCount ?? 0,
      noShowCount,
      walkInCount: summaryRow?.walkInCount ?? 0,
      appointmentCount: summaryRow?.appointmentCount ?? 0,
      priorityCount: summaryRow?.priorityCount ?? 0,
      completionRate: toPercentage(completedCount, totalTokens),
      noShowRate: toPercentage(noShowCount, totalTokens),
      avgWaitMinutes: toRoundedOneDecimal(summaryRow?.avgWaitMinutes),
      avgConsultationMinutes: toRoundedOneDecimal(
        summaryRow?.avgConsultationMinutes,
      ),
      peakHour: topPeak,
    },
    daily,
    peakHours,
    doctors: doctorBreakdown,
  };
};

const exportClinicAnalyticsCsv = async (
  clinicId: number,
  range: AnalyticsRange,
): Promise<{ filename: string; csv: string }> => {
  const report = await getClinicAnalytics(clinicId, range);

  const rows: Array<Array<string | number | boolean | null | undefined>> = [
    ["Clinic Queue Analytics Report (Counts & Durations Only — No Patient PII)"],
    ["Range", report.range, "Start Date", report.startDate, "End Date", report.endDate, "Timezone", report.timezone],
    [],
    ["SUMMARY METRICS"],
    [
      "Total Patients",
      "Completed",
      "Waiting",
      "Called",
      "Skipped",
      "Cancelled",
      "No-Show",
      "Walk-In",
      "Appointment",
      "Priority",
      "Completion Rate (%)",
      "No-Show Rate (%)",
      "Avg Wait (min)",
      "Avg Consultation (min)",
      "Peak Hour",
    ],
    [
      report.summary.totalTokens,
      report.summary.completedCount,
      report.summary.waitingCount,
      report.summary.calledCount,
      report.summary.skippedCount,
      report.summary.cancelledCount,
      report.summary.noShowCount,
      report.summary.walkInCount,
      report.summary.appointmentCount,
      report.summary.priorityCount,
      report.summary.completionRate,
      report.summary.noShowRate,
      report.summary.avgWaitMinutes ?? "",
      report.summary.avgConsultationMinutes ?? "",
      report.summary.peakHour
        ? `${report.summary.peakHour.label} (${report.summary.peakHour.count})`
        : "",
    ],
    [],
    ["DAILY BREAKDOWN"],
    ["Date", "Total", "Completed", "Active", "Cancelled/No-Show", "Avg Wait (min)"],
    ...report.daily.map((d) => [
      d.date,
      d.total,
      d.completed,
      d.active,
      d.cancelledOrNoShow,
      d.avgWaitMinutes ?? "",
    ]),
    [],
    ["PER-DOCTOR PERFORMANCE"],
    [
      "Doctor",
      "Specialization",
      "Queues Opened",
      "Total",
      "Completed",
      "Active",
      "No-Show",
      "Cancelled",
      "No-Show Rate (%)",
      "Avg Wait (min)",
      "Avg Consultation (min)",
    ],
    ...report.doctors.map((doc) => [
      doc.doctorName,
      doc.specialization,
      doc.queuesOpened,
      doc.totalTokens,
      doc.completedCount,
      doc.waitingCount,
      doc.noShowCount,
      doc.cancelledCount,
      doc.noShowRate,
      doc.avgWaitMinutes ?? "",
      doc.avgConsultationMinutes ?? "",
    ]),
  ];

  return {
    filename: `clinic-analytics-${report.range}-${report.endDate}.csv`,
    csv: buildCsvDocument(rows),
  };
};

export {
  exportClinicAnalyticsCsv,
  getClinicAnalytics,
  resolveAnalyticsDateWindow,
  toPercentage,
  toRoundedOneDecimal,
};
