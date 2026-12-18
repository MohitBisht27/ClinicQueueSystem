import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, KeyRound, Loader2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "@/api/auth.api";
import { extractApiError } from "@/api/axios";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { AuthHeroBanner } from "@/components/auth/AuthHeroBanner";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormIconInput } from "@/components/auth/FormIconInput";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "@/schemas/auth.schema";
import type { ApiErrorPayload } from "@/types/auth.types";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      token: searchParams.get("token") ?? "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setError(null);
    try {
      await authApi.resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      });
      toast.success("Password reset successfully. Please log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <AuthShell>
      <AuthHeroBanner />

      <div className="flex flex-1 flex-col justify-between px-6 pb-8 pt-2 sm:px-8 sm:pb-9">
        <div>
          <AuthHeading
            title="Set new password"
            subtitle="Complete Clinic Admin password reset"
            className="mb-6"
          />

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              <ApiErrorBanner error={error} />

              <FormIconInput
                control={form.control}
                name="token"
                type="text"
                placeholder="64-character reset token"
                icon={KeyRound}
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="newPassword"
                type="password"
                placeholder="New strong password (12+ chars)"
                icon={Lock}
                autoComplete="new-password"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                icon={Lock}
                autoComplete="new-password"
                disabled={isSubmitting}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  size="pill"
                  disabled={isSubmitting}
                  className="w-full shadow-[0_10px_24px_-6px_rgba(52,115,98,0.55)]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4.5 animate-spin" />
                      Resetting password...
                    </>
                  ) : (
                    "Reset Password"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>

        <p className="mt-8 text-center text-xs sm:text-sm text-[#8a9893]">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-[#2d6958] underline underline-offset-4 transition-colors hover:text-[#1f4d40]"
          >
            <ArrowLeft className="size-3.5" />
            Back to Login
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
