import { useCallback, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  Inbox,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { extractApiError } from "@/api/axios";
import { publicQueueApi } from "@/api/publicQueue.api";
import clinicCrossUrl from "@/assets/clinic.svg";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NotificationBanner } from "@/components/ui/NotificationBanner";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getSoundAlertsEnabled, playTurnChime } from "@/lib/alerts";
import {
  createVisitRequestFormSchema,
  type CreateVisitRequestFormValues,
} from "@/schemas/dashboard.schema";
import type { ApiErrorPayload } from "@/types/auth.types";
import type {
  PublicClinicCheckInInfo,
  PublicVisitRequestDetails,
} from "@/types/dashboard.types";

export function PublicClinicVisitRequestPage() {
  const { clinicPublicId } = useParams<{ clinicPublicId: string }>();
  const navigate = useNavigate();

  const [clinic, setClinic] = useState<PublicClinicCheckInInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<ApiErrorPayload | null>(null);
  const [submitError, setSubmitError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<CreateVisitRequestFormValues>({
    resolver: zodResolver(createVisitRequestFormSchema),
    defaultValues: {
      patientName: "",
      patientPhone: "",
      patientEmail: "",
      reason: "",
      preferredDoctorId: undefined,
    },
  });

  const loadClinic = useCallback(async () => {
    if (!clinicPublicId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await publicQueueApi.getPublicClinicCheckIn(clinicPublicId);
      setClinic(res.data.clinic);
    } catch (err) {
      setLoadError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [clinicPublicId]);

  useEffect(() => {
    void loadClinic();
  }, [loadClinic]);

  const onSubmit = async (values: CreateVisitRequestFormValues) => {
    if (!clinicPublicId) return;
    setSubmitError(null);
    try {
      const cleanedEmail = values.patientEmail?.trim();
      const res = await publicQueueApi.submitVisitRequest(clinicPublicId, {
        ...values,
        patientEmail: cleanedEmail ? cleanedEmail : undefined,
      });
      toast.success("Visit request submitted to reception");
      navigate(`/v/${res.data.visitRequest.publicId}`, { replace: true });
    } catch (err) {
      setSubmitError(extractApiError(err));
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f8f6] px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <img src={clinicCrossUrl} alt="Base92" className="h-8 w-8" />
          <span className="text-lg font-bold text-[#1e3f35]">
            Base92 · Clinic Check-In
          </span>
        </div>

        {loading ? (
          <Skeleton className="h-96 w-full" />
        ) : loadError ? (
          <Card>
            <CardContent className="space-y-4 p-6">
              <ApiErrorBanner error={loadError} />
              <Button variant="outline" onClick={() => void loadClinic()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          clinic && (
            <Card className="border-[#dce7e2]">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={clinic.openQueuesCount > 0 ? "open" : "paused"}
                  >
                    {clinic.openQueuesCount} open{" "}
                    {clinic.openQueuesCount === 1 ? "doctor" : "doctors"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Reception Desk Triage
                  </span>
                </div>
                <CardTitle className="text-xl text-[#1e3f35]">
                  {clinic.name}
                </CardTitle>
                <CardDescription className="flex items-center gap-1.5">
                  <MapPin className="size-3.5" />
                  {clinic.address}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form
                  onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
                  className="space-y-4"
                >
                  <ApiErrorBanner error={submitError} />

                  <div className="space-y-1.5">
                    <Label htmlFor="vr-name">Your Name</Label>
                    <Input
                      id="vr-name"
                      placeholder="Enter your full name"
                      {...form.register("patientName")}
                    />
                    {form.formState.errors.patientName && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.patientName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="vr-phone">Phone Number</Label>
                    <Input
                      id="vr-phone"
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
                    <Label htmlFor="vr-email">
                      Email{" "}
                      <span className="text-xs text-muted-foreground">
                        (optional, for turn alerts)
                      </span>
                    </Label>
                    <Input
                      id="vr-email"
                      type="email"
                      placeholder="you@example.com"
                      {...form.register("patientEmail")}
                    />
                    {form.formState.errors.patientEmail && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.patientEmail.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="vr-reason">Reason for Visit</Label>
                    <Input
                      id="vr-reason"
                      placeholder="e.g., Consultation, follow-up, fever check"
                      {...form.register("reason")}
                    />
                    {form.formState.errors.reason && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.reason.message}
                      </p>
                    )}
                  </div>

                  {clinic.doctors.length > 0 && (
                    <div className="space-y-1.5">
                      <Label htmlFor="vr-doctor">
                        Preferred Doctor{" "}
                        <span className="text-xs text-muted-foreground">
                          (optional)
                        </span>
                      </Label>
                      <Select
                        id="vr-doctor"
                        onChange={(e) => {
                          const val = e.target.value;
                          form.setValue(
                            "preferredDoctorId",
                            val ? Number(val) : undefined,
                          );
                        }}
                      >
                        <option value="">Any available doctor</option>
                        {clinic.doctors.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.name} ({doc.specialization})
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting
                      ? "Submitting Request..."
                      : "Check In at Reception"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )
        )}
      </div>
    </main>
  );
}

export function PublicVisitRequestStatusPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const [requestInfo, setRequestInfo] =
    useState<PublicVisitRequestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiErrorPayload | null>(null);

  const loadStatus = useCallback(async () => {
    if (!publicId) return;
    try {
      const res = await publicQueueApi.getPublicVisitRequest(publicId);
      const next = res.data.visitRequest;
      setRequestInfo(next);
      setError(null);

      if (next.status === "assigned" && next.assignedTokenPublicId) {
        if (getSoundAlertsEnabled(true)) {
          void playTurnChime();
        }
        toast.success(
          `Assigned to ${next.assignedDoctorName ?? "doctor"} as Token #${next.assignedTokenNumber}`,
        );
        navigate(`/t/${next.assignedTokenPublicId}`, { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [navigate, publicId]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (requestInfo && requestInfo.status !== "pending") return;
    const timer = window.setInterval(() => {
      void loadStatus();
    }, 8_000);
    return () => window.clearInterval(timer);
  }, [loadStatus, requestInfo]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f8f6] px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <img src={clinicCrossUrl} alt="Base92" className="h-8 w-8" />
          <span className="text-lg font-bold text-[#1e3f35]">
            Base92 · Reception Triage Status
          </span>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : error ? (
          <Card>
            <CardContent className="space-y-4 p-6">
              <ApiErrorBanner error={error} />
              <Button variant="outline" onClick={() => void loadStatus()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          requestInfo && (
            <>
              {requestInfo.status === "pending" && (
                <NotificationBanner
                  tone="info"
                  title="Waiting for Reception Assignment"
                  description="We will move you straight to your live doctor token as soon as reception assigns a doctor."
                />
              )}

              <Card className="border-[#dce7e2] text-center">
                <CardHeader>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {requestInfo.clinicName}
                  </p>
                  <div className="flex justify-center pt-1">
                    <Badge
                      variant={
                        requestInfo.status === "pending"
                          ? "paused"
                          : requestInfo.status === "assigned"
                            ? "open"
                            : "inactive"
                      }
                      className="capitalize"
                    >
                      {requestInfo.status}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2 text-xl text-[#1e3f35]">
                    {requestInfo.status === "pending"
                      ? "Check-In Received"
                      : requestInfo.status === "assigned"
                        ? `Assigned to ${requestInfo.assignedDoctorName ?? "Doctor"}`
                        : "Visit Request Cancelled"}
                  </CardTitle>
                  <CardDescription>
                    {requestInfo.status === "pending"
                      ? "Auto-refreshes every 8 seconds"
                      : requestInfo.status === "assigned"
                        ? `Token #${requestInfo.assignedTokenNumber}`
                        : "Please check with reception if you need help."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {requestInfo.status === "pending" && (
                    <div className="rounded-xl bg-[#f4f8f6] p-4">
                      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="size-3.5" />
                        Desk Triage Position
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                        #{requestInfo.pendingPosition ?? 1}
                      </p>
                    </div>
                  )}

                  {requestInfo.status === "assigned" &&
                    requestInfo.assignedTokenPublicId && (
                      <div className="space-y-3 rounded-xl border border-[#b9e2cf] bg-[#e5f5ed] p-4 text-sm text-[#1f5e48]">
                        <CheckCircle2 className="mx-auto size-5" />
                        <p className="font-semibold">
                          Your token #{requestInfo.assignedTokenNumber} is ready!
                        </p>
                        <Button
                          size="sm"
                          onClick={() =>
                            navigate(`/t/${requestInfo.assignedTokenPublicId}`)
                          }
                        >
                          Open Live Token Tracker
                        </Button>
                      </div>
                    )}

                  {requestInfo.status === "cancelled" && (
                    <div className="rounded-xl border border-[#f3d49b] bg-[#fef9ee] p-4 text-sm text-[#7a4b0b]">
                      <Inbox className="mx-auto mb-1 size-5" />
                      This visit request is no longer active.
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadStatus()}
                  >
                    <RefreshCw className="size-3.5" />
                    Refresh Now
                  </Button>
                </CardContent>
              </Card>
            </>
          )
        )}
      </div>
    </main>
  );
}
