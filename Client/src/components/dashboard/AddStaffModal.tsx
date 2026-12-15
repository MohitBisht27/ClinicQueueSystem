import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  createStaffFormSchema,
  type CreateStaffFormValues,
} from "@/schemas/dashboard.schema";
import { useAppDispatch } from "@/store/hooks";
import { createStaffMember } from "@/store/slices/dashboardSlice";
import type { ApiErrorPayload } from "@/types/auth.types";

interface AddStaffModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddStaffModal({ open, onClose }: AddStaffModalProps) {
  const dispatch = useAppDispatch();
  const [apiError, setApiError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<CreateStaffFormValues>({
    resolver: zodResolver(createStaffFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "receptionist",
    },
  });

  const selectedRole = form.watch("role");

  useEffect(() => {
    if (!open) {
      form.reset({
        name: "",
        email: "",
        password: "",
        role: "receptionist",
      });
      setApiError(null);
    }
  }, [open, form]);

  const onSubmit = async (values: CreateStaffFormValues) => {
    setApiError(null);
    const result = await dispatch(createStaffMember(values));
    if (createStaffMember.fulfilled.match(result)) {
      toast.success(
        `${result.payload.role === "doctor" ? "Doctor" : "Receptionist"} added`,
      );
      onClose();
    } else if (result.payload) {
      setApiError(result.payload);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Staff Member"
      description="Create a new doctor or receptionist account for your clinic."
    >
      <form
        onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        className="space-y-4"
      >
        <ApiErrorBanner error={apiError} />

        <div className="space-y-1.5">
          <Label htmlFor="staff-role">Role</Label>
          <Select
            id="staff-role"
            value={selectedRole}
            onChange={(e) => {
              const role =
                e.target.value === "doctor" ? "doctor" : "receptionist";
              if (role === "doctor") {
                form.setValue("role", "doctor");
                form.setValue("specialization", "");
              } else {
                form.setValue("role", "receptionist");
              }
            }}
          >
            <option value="receptionist">Receptionist</option>
            <option value="doctor">Doctor</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="staff-name">Full Name</Label>
          <Input
            id="staff-name"
            placeholder={
              selectedRole === "doctor" ? "Dr. Priya Ross" : "Asha Nair"
            }
            {...form.register("name")}
          />
          {form.formState.errors.name && (
            <p className="text-xs text-destructive">
              {form.formState.errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="staff-email">Email Address</Label>
          <Input
            id="staff-email"
            type="email"
            placeholder="staff@clinic.com"
            {...form.register("email")}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-destructive">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>

        {selectedRole === "doctor" && (
          <div className="space-y-1.5">
            <Label htmlFor="staff-specialization">Specialization</Label>
            <Input
              id="staff-specialization"
              placeholder="Cardiology, Pediatrics, General..."
              {...form.register("specialization")}
            />
            {"specialization" in form.formState.errors &&
              form.formState.errors.specialization && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.specialization.message}
                </p>
              )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="staff-password">Temporary Password</Label>
          <PasswordInput
            id="staff-password"
            placeholder="Min 12 chars with upper, lower, number, symbol"
            autoComplete="new-password"
            {...form.register("password")}
          />
          {form.formState.errors.password && (
            <p className="text-xs text-destructive">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Creating..." : "Create Account"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
