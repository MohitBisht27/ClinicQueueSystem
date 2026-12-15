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

interface AddTokenModalProps {
  open: boolean;
  queueId: number | null;
  doctorName?: string;
  onClose: () => void;
}

export function AddTokenModal({
  open,
  queueId,
  doctorName,
  onClose,
}: AddTokenModalProps) {
  const dispatch = useAppDispatch();
  const [apiError, setApiError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<CreateStaffTokenFormValues>({
    resolver: zodResolver(createStaffTokenFormSchema),
    defaultValues: {
      patientName: "",
      patientPhone: "",
      source: "walk_in",
      isPriority: false,
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset({
        patientName: "",
        patientPhone: "",
        source: "walk_in",
        isPriority: false,
      });
      setApiError(null);
    }
  }, [open, form]);

  const onSubmit = async (values: CreateStaffTokenFormValues) => {
    if (queueId === null) return;
    setApiError(null);
    const result = await dispatch(
      issueStaffToken({ queueId, payload: values }),
    );
    if (issueStaffToken.fulfilled.match(result)) {
      toast.success(`Issued token #${result.payload.token.tokenNumber}`);
      onClose();
    } else if (result.payload) {
      setApiError(result.payload);
    }
  };

  return (
    <Modal
      open={open && queueId !== null}
      onClose={onClose}
      title="Issue Patient Token"
      description={
        doctorName
          ? `Add a walk-in, appointment, or priority token for ${doctorName}.`
          : "Add a token to the selected queue."
      }
    >
      <form
        onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        className="space-y-4"
      >
        <ApiErrorBanner error={apiError} />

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
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Issuing..." : "Issue Token"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
