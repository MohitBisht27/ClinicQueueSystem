import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  ChevronLeft,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormIconInput } from "@/components/auth/FormIconInput";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  registerFormSchema,
  toRegisterPayload,
  type RegisterFormValues,
} from "@/schemas/auth.schema";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearAuthError,
  registerClinicAdmin,
} from "@/store/slices/authSlice";

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { status, error } = useAppSelector((state) => state.auth);
  const isSubmitting = status === "loading";

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      clinicName: "",
      clinicAddress: "",
      clinicPhone: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const onSubmit = async (values: RegisterFormValues) => {
    const result = await dispatch(
      registerClinicAdmin(toRegisterPayload(values)),
    );

    if (registerClinicAdmin.fulfilled.match(result)) {
      toast.success("Clinic account created successfully");
      navigate("/", { replace: true });
    }
  };

  return (
    <AuthShell className="sm:max-w-[460px]">
      <div className="flex flex-1 flex-col justify-between px-6 pb-8 pt-6 sm:px-8 sm:pb-9 sm:pt-7">
        <div>
          <div className="mb-3 flex items-center">
            <Button
              asChild
              variant="secondary"
              size="icon"
              className="size-9 rounded-full bg-[#eef1ef] text-[#244b3e] hover:bg-[#e1e7e4]"
            >
              <Link to="/login" replace aria-label="Back to login">
                <ChevronLeft className="size-5" />
              </Link>
            </Button>
          </div>

          <AuthHeading
            title="Register"
            subtitle="Create your new account"
            className="mb-6"
          />

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="space-y-3.5"
            >
              <ApiErrorBanner error={error} />

              <FormIconInput
                control={form.control}
                name="name"
                type="text"
                placeholder="Full Name"
                icon={User}
                autoComplete="name"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="email"
                type="email"
                placeholder="Email Address"
                icon={Mail}
                autoComplete="email"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="clinicName"
                type="text"
                placeholder="Clinic Name"
                icon={Building2}
                autoComplete="organization"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="clinicAddress"
                type="text"
                placeholder="Clinic Address"
                icon={MapPin}
                autoComplete="street-address"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="clinicPhone"
                type="tel"
                placeholder="Clinic Phone (e.g. +14155552671)"
                icon={Phone}
                autoComplete="tel"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="password"
                type="password"
                placeholder="Password"
                icon={Lock}
                autoComplete="new-password"
                description="12+ characters with uppercase, lowercase, number, and symbol"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="confirmPassword"
                type="password"
                placeholder="Confirm password"
                icon={Lock}
                autoComplete="new-password"
                disabled={isSubmitting}
              />

              <div className="pt-3">
                <Button
                  type="submit"
                  size="pill"
                  disabled={isSubmitting}
                  className="w-full shadow-[0_10px_24px_-6px_rgba(52,115,98,0.55)]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4.5 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Sign Up"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>

        <p className="mt-7 text-center text-xs sm:text-sm text-[#8a9893]">
          Already have an account?{" "}
          <Link
            to="/login"
            replace
            className="font-semibold text-[#2d6958] underline underline-offset-4 transition-colors hover:text-[#1f4d40]"
          >
            Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
