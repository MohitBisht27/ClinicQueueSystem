import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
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
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "@/schemas/auth.schema";
import type { ApiErrorPayload } from "@/types/auth.types";

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setError(null);
    try {
      await authApi.forgotPassword(values);
      setSubmitted(true);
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
            title="Reset password"
            subtitle="Recover clinic admin or staff access"
            className="mb-6"
          />

          {submitted ? (
            <div className="space-y-4 rounded-2xl border border-[#b9e2cf] bg-[#e5f5ed] p-5 text-sm text-[#1f5e48]">
              <CheckCircle2 className="size-6" />
              <p className="font-semibold text-[#1e3f35]">Request processed</p>
              <p className="text-xs leading-relaxed">
                If an active <strong>Clinic Admin</strong> account matches that
                email, a reset link has been sent. If it is a{" "}
                <strong>Doctor</strong> or <strong>Receptionist</strong>{" "}
                account, a reset request has been forwarded to your Clinic Admin.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button asChild size="sm">
                  <Link to="/login">Back to Login</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/reset-password">Have a reset token?</Link>
                </Button>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                noValidate
                className="space-y-4"
              >
                <p className="rounded-xl border border-[#dce7e2] bg-[#f4f8f6] px-3.5 py-2.5 text-xs text-[#244b3e]">
                  <strong>Admins</strong> receive a reset link via email.{" "}
                  <strong>Doctors &amp; Receptionists</strong> automatically send
                  a reset request to their Clinic Admin.
                </p>

                <ApiErrorBanner error={error} />

                <FormIconInput
                  control={form.control}
                  name="email"
                  type="email"
                  placeholder="Enter your account email"
                  icon={Mail}
                  autoComplete="email"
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
                        Sending request...
                      </>
                    ) : (
                      "Send Reset Request"
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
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
