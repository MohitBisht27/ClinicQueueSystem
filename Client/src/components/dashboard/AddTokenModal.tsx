import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  createStaffTokenFormSchema,
  type CreateStaffTokenFormValues,
} from "@/schemas/dashboard.schema";
import { useAppDispatch } from "@/store/hooks";
import { issueStaffToken } from "@/store/slices/dashboardSlice";
import type { ApiErrorPayload } from "@/types/auth.types";
import type { QueueListItem } from "@/types/dashboard.types";

interface AddTokenModalProps {
  open: boolean;
  queueId: number | null;
  queues?: QueueListItem[];
  doctorName?: string;
  onClose: () => void;
}

export function AddTokenModal({
  open,
  queueId,
  queues = [],
  doctorName,
  onClose,
}: AddTokenModalProps) {
  const dispatch = useAppDispatch();
  const [apiError, setApiError] = useState<ApiErrorPayload | null>(null);

  const openQueues = queues.filter((q) => q.status === "open");
  const [selectedQueueId, setSelectedQueueId] = useState<number | null>(
    queueId,
  );

  const form = useForm<CreateStaffTokenFormValues>({
    resolver: zodResolver(createStaffTokenFormSchema),
    defaultValues: {
      patientName: "",
      patientPhone: "",
      patientEmail: "",
      source: "walk_in",
      isPriority: false,
    },
  });

  useEffect(() => {
    if (open) {
      const initialId = queueId ?? openQueues[0]?.id ?? null;
      setSelectedQueueId(initialId);
      setApiError(null);
    } else {
      form.reset({
        patientName: "",
        patientPhone: "",
        patientEmail: "",
        source: "walk_in",
        isPriority: false,
      });
      setApiError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, queueId, form]);

  const activeQueueId = queueId ?? selectedQueueId;
  const activeQueue = queues.find((q) => q.id === activeQueueId);
  const resolvedDoctorName = doctorName ?? activeQueue?.doctorName;
  const showQueuePicker = queueId === null && openQueues.length > 0;

  const onSubmit = async (values: CreateStaffTokenFormValues) => {
    if (activeQueueId === null) return;
    setApiError(null);
    const cleanedEmail = values.patientEmail?.trim();
    const result = await dispatch(
      issueStaffToken({
        queueId: activeQueueId,
        payload: {
          ...values,
          patientEmail: cleanedEmail ? cleanedEmail : undefined,
        },
      }),
    );
    if (issueStaffToken.fulfilled.match(result)) {
      toast.success(
        `Added ${result.payload.token.patientName} as token #${result.payload.token.tokenNumber}`,
      );
      onClose();
    } else if (result.payload) {
      setApiError(result.payload);
    }
  };

  return (
    <Modal
      open={open && (queueId !== null || openQueues.length > 0)}
      onClose={onClose}
      title="Add Patient (Manual)"
      description={
        resolvedDoctorName
          ? `Issue a manual walk-in, appointment, or priority token for ${resolvedDoctorName}.`
          : "Select an open doctor queue and enter patient details."
      }
    >
      <form
        onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        className="space-y-4"
      >
        <ApiErrorBanner error={apiError} />

        {showQueuePicker && (
          <div className="space-y-1.5">
            <Label htmlFor="token-queue-select">Doctor Queue</Label>
            <Select
              id="token-queue-select"
              value={activeQueueId ?? ""}
              onChange={(e) => setSelectedQueueId(Number(e.target.value))}
            >
              {openQueues.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.doctorName} ({q.specialization}) — {q.queueDate}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="token-patient-name">Patient Name</Label>
          <Input
            id="token-patient-name"
            placeholder="Omar Haddad"
            {...form.register("patientName")}
          />
          {form.formState.errors.patientName && (
            <p className="text-xs text-destructive">
              {form.formState.errors.patientName.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="token-patient-phone">Phone Number</Label>
          <Input
            id="token-patient-phone"
            placeholder="+919876543210"
            {...form.register("patientPhone")}
          />
          {form.formState.errors.patientPhone && (
            <p className="text-xs text-destructive">
              {form.formState.errors.patientPhone.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="token-patient-email">
            Email <span className="text-xs text-muted-foreground">(optional, for turn email alert)</span>
          </Label>
          <Input
            id="token-patient-email"
            type="email"
            placeholder="patient@example.com"
            {...form.register("patientEmail")}
          />
          {form.formState.errors.patientEmail && (
            <p className="text-xs text-destructive">
              {form.formState.errors.patientEmail.message}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="token-source">Source</Label>
            <Select id="token-source" {...form.register("source")}>
              <option value="walk_in">Walk-in</option>
              <option value="appointment">Appointment</option>
            </Select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#1e3f35]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border accent-primary"
                {...form.register("isPriority")}
              />
              Priority Patient (Jump Queue)
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={form.formState.isSubmitting || activeQueueId === null}
          >
            {form.formState.isSubmitting ? "Adding..." : "Add Patient"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
