import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { extractApiError } from "@/api/axios";
import { clinicApi } from "@/api/clinic.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useAppDispatch } from "@/store/hooks";
import { saveDoctorSchedules } from "@/store/slices/dashboardSlice";
import type { UpdateDoctorScheduleItem } from "@/types/dashboard.types";

const WEEK_DAYS: ReadonlyArray<{ dayOfWeek: number; label: string }> = [
  { dayOfWeek: 1, label: "Monday" },
  { dayOfWeek: 2, label: "Tuesday" },
  { dayOfWeek: 3, label: "Wednesday" },
  { dayOfWeek: 4, label: "Thursday" },
  { dayOfWeek: 5, label: "Friday" },
  { dayOfWeek: 6, label: "Saturday" },
  { dayOfWeek: 0, label: "Sunday" },
];

const buildDefaultWeek = (): UpdateDoctorScheduleItem[] =>
  WEEK_DAYS.map((day) => ({
    dayOfWeek: day.dayOfWeek,
    startTime: "09:00",
    endTime: "17:00",
    isActive: day.dayOfWeek >= 1 && day.dayOfWeek <= 5,
  }));

interface DoctorScheduleModalProps {
  doctor: {
    doctorId: number;
    name: string;
    specialization: string | null;
  } | null;
  onClose: () => void;
}

export function DoctorScheduleModal({
  doctor,
  onClose,
}: DoctorScheduleModalProps) {
  const dispatch = useAppDispatch();
  const [rows, setRows] = useState<UpdateDoctorScheduleItem[]>(buildDefaultWeek);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!doctor) return;
    let isCancelled = false;

    const loadSchedule = async () => {
      setLoading(true);
      setValidationError(null);
      try {
        const res = await clinicApi.getDoctorSchedules(doctor.doctorId);
        if (isCancelled) return;
        const existingByDay = new Map(
          res.data.schedules.map((s) => [s.dayOfWeek, s]),
        );
        if (existingByDay.size === 0) {
          setRows(buildDefaultWeek());
        } else {
          setRows(
            WEEK_DAYS.map((day) => {
              const saved = existingByDay.get(day.dayOfWeek);
              return saved
                ? {
                    dayOfWeek: day.dayOfWeek,
                    startTime: saved.startTime,
                    endTime: saved.endTime,
                    isActive: saved.isActive,
                  }
                : {
                    dayOfWeek: day.dayOfWeek,
                    startTime: "09:00",
                    endTime: "17:00",
                    isActive: false,
                  };
            }),
          );
        }
      } catch (err) {
        if (!isCancelled) {
          toast.error(extractApiError(err).message);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    void loadSchedule();
    return () => {
      isCancelled = true;
    };
  }, [doctor]);

  const updateRow = (
    dayOfWeek: number,
    patch: Partial<UpdateDoctorScheduleItem>,
  ) => {
    setValidationError(null);
    setRows((prev) =>
      prev.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row,
      ),
    );
  };

  const handleSave = async () => {
    if (!doctor) return;
    for (const row of rows) {
      if (row.isActive && row.startTime >= row.endTime) {
        const dayLabel =
          WEEK_DAYS.find((d) => d.dayOfWeek === row.dayOfWeek)?.label ??
          "Selected day";
        setValidationError(
          `${dayLabel}: end time must be after start time`,
        );
        return;
      }
    }

    setSaving(true);
    setValidationError(null);
    const result = await dispatch(
      saveDoctorSchedules({
        doctorId: doctor.doctorId,
        schedules: rows,
      }),
    );
    setSaving(false);

    if (saveDoctorSchedules.fulfilled.match(result)) {
      toast.success(`Duty schedule updated for ${doctor.name}`);
      onClose();
    } else if (result.payload) {
      setValidationError(result.payload.message);
    }
  };

  return (
    <Modal
      open={Boolean(doctor)}
      onClose={onClose}
      title={doctor ? `Duty Schedule — ${doctor.name}` : "Doctor Duty Schedule"}
      description={
        doctor?.specialization
          ? `${doctor.specialization} · Weekly clinic consultation hours (IST)`
          : "Weekly clinic consultation hours (IST)"
      }
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {validationError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {validationError}
          </div>
        )}

        {loading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Loading weekly duty schedule...
          </p>
        ) : (
          <div className="divide-y divide-[#ebf0ed] rounded-xl border border-[#dce7e2]">
            {rows.map((row) => {
              const dayInfo = WEEK_DAYS.find(
                (d) => d.dayOfWeek === row.dayOfWeek,
              )!;
              return (
                <div
                  key={row.dayOfWeek}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <label className="flex min-w-32 cursor-pointer items-center gap-2.5 font-medium text-[#1e3f35]">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { isActive: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-border accent-primary"
                    />
                    {dayInfo.label}
                  </label>

                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={row.startTime}
                      disabled={!row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { startTime: e.target.value })
                      }
                      className="h-8 w-28 text-xs"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={row.endTime}
                      disabled={!row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { endTime: e.target.value })
                      }
                      className="h-8 w-28 text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5" />
            Shown to reception when assigning visits
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={loading || saving}
            >
              {saving ? "Saving..." : "Save Schedule"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
