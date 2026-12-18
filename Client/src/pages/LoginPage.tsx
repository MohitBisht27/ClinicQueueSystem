import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Lock, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { AuthHeading } from "@/components/auth/AuthHeading";
import { AuthHeroBanner } from "@/components/auth/AuthHeroBanner";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormIconInput } from "@/components/auth/FormIconInput";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { loginFormSchema, type LoginFormValues } from "@/schemas/auth.schema";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuthError, loginUser } from "@/store/slices/authSlice";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error } = useAppSelector((state) => state.auth);
  const isSubmitting = status === "loading";

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const onSubmit = async (values: LoginFormValues) => {
    const result = await dispatch(loginUser(values));

    if (loginUser.fulfilled.match(result)) {
      toast.success(`Welcome back, ${result.payload.user.name}`);
      const fromPath = (location.state as LocationState | null)?.from?.pathname;
      const redirectTo =
        fromPath && fromPath !== "/login" && fromPath !== "/register"
          ? fromPath
          : "/";
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <AuthShell>
      <AuthHeroBanner />

      <div className="flex flex-1 flex-col justify-between px-6 pb-8 pt-2 sm:px-8 sm:pb-9">
        <div>
          <AuthHeading
            title="Welcome back"
            subtitle="login to your account"
            className="mb-7"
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
                name="email"
                type="email"
                placeholder="Enter Email"
                icon={Mail}
                autoComplete="email"
                disabled={isSubmitting}
              />

              <FormIconInput
                control={form.control}
                name="password"
                type="password"
                placeholder="Password"
                icon={Lock}
                autoComplete="current-password"
                disabled={isSubmitting}
              />

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#2d6958] underline underline-offset-4 transition-colors hover:text-[#1f4d40]"
                >
                  Forgot password?
                </Link>
              </div>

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
                      Logging in...
                    </>
                  ) : (
                    "Login"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>

        <p className="mt-8 text-center text-xs sm:text-sm text-[#8a9893]">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            replace
            className="font-semibold text-[#2d6958] underline underline-offset-4 transition-colors hover:text-[#1f4d40]"
          >
            Signup
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
