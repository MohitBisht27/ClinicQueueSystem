import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Stethoscope,
  Volume2,
  VolumeX,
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  getBrowserAlertsEnabled,
  getNotificationPermissionState,
  getSoundAlertsEnabled,
  playTurnChime,
  requestBrowserNotificationPermission,
  setBrowserAlertsEnabled,
  setSoundAlertsEnabled,
  showBrowserNotification,
  type NotificationPermissionState,
} from "@/lib/alerts";
import { formatTime } from "@/lib/formatters";
import {
  joinPublicQueueFormSchema,
  type JoinPublicQueueFormValues,
} from "@/schemas/dashboard.schema";
import type { ApiErrorPayload } from "@/types/auth.types";
import type {
  PublicQueueDetails,
  PublicTokenStatus,
} from "@/types/dashboard.types";

export function PublicQueueJoinPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();

  const [queue, setQueue] = useState<PublicQueueDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<ApiErrorPayload | null>(null);
  const [submitError, setSubmitError] = useState<ApiErrorPayload | null>(null);

  const form = useForm<JoinPublicQueueFormValues>({
    resolver: zodResolver(joinPublicQueueFormSchema),
    defaultValues: { patientName: "", patientPhone: "", patientEmail: "" },
  });

  const loadQueue = useCallback(async () => {
    if (!publicId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await publicQueueApi.getPublicQueue(publicId);
      setQueue(res.data.queue);
    } catch (err) {
      setLoadError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [publicId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const onSubmit = async (values: JoinPublicQueueFormValues) => {
    if (!publicId) return;
    setSubmitError(null);
    try {
      const cleanedEmail = values.patientEmail?.trim();
      const res = await publicQueueApi.joinPublicQueue(publicId, {
        ...values,
        patientEmail: cleanedEmail ? cleanedEmail : undefined,
      });
      toast.success(`Token #${res.data.token.tokenNumber} issued`);
      navigate(`/t/${res.data.token.publicId}`, { replace: true });
    } catch (err) {
      setSubmitError(extractApiError(err));
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f8f6] px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <img src={clinicCrossUrl} alt="Base92" className="h-8 w-8" />
          <span className="text-lg font-bold text-[#1e3f35]">Base92</span>
        </div>

        {loading ? (
          <Skeleton className="h-80 w-full" />
        ) : loadError ? (
          <Card>
            <CardHeader>
              <CardTitle>Queue Unavailable</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ApiErrorBanner error={loadError} />
              <Button variant="outline" onClick={() => void loadQueue()}>
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : (
          queue && (
            <Card className="border-[#dce7e2]">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={queue.status} className="capitalize">
                    Queue {queue.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {queue.queueDate}
                  </span>
                </div>
                <CardTitle className="text-xl text-[#1e3f35]">
                  {queue.clinicName}
                </CardTitle>
                <CardDescription className="space-y-1">
                  <span className="flex items-center gap-1.5 text-[#244b3e]">
                    <Stethoscope className="size-4 text-primary" />
                    {queue.doctorName} · {queue.specialization}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5" />
                    {queue.clinicAddress}
                  </span>
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f4f8f6] p-3 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Now Serving</p>
                    <p className="text-lg font-bold tabular-nums text-[#1e3f35]">
                      {queue.currentTokenNumber
                        ? `#${queue.currentTokenNumber}`
                        : "—"}
                    </p>
                  </div>
                  <div className="border-l border-[#dce7e2]">
                    <p className="text-xs text-muted-foreground">Waiting</p>
                    <p className="text-lg font-bold tabular-nums text-primary">
                      {queue.waitingCount}
                    </p>
                  </div>
                </div>

                {queue.status !== "open" ? (
                  <div className="rounded-xl border border-[#f3d49b] bg-[#fef9ee] p-4 text-center text-sm text-[#7a4b0b]">
                    This queue is currently <strong>{queue.status}</strong> and
                    not accepting new walk-ins right now.
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
                    className="space-y-4"
                  >
                    <ApiErrorBanner error={submitError} />

                    <div className="space-y-1.5">
                      <Label htmlFor="join-name">Your Name</Label>
                      <Input
                        id="join-name"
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
                      <Label htmlFor="join-phone">Phone Number</Label>
                      <Input
                        id="join-phone"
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
                      <Label htmlFor="join-email">
                        Email{" "}
                        <span className="text-xs text-muted-foreground">
                          (optional, for turn alerts)
                        </span>
                      </Label>
                      <Input
                        id="join-email"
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

                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting
                        ? "Joining Queue..."
                        : "Get My Queue Token"}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          )
        )}
      </div>
    </main>
  );
}

const TERMINAL_TOKEN_STATUSES = new Set<PublicTokenStatus["status"]>([
  "done",
  "skipped",
  "cancelled",
  "no_show",
]);

const TOKEN_STATUS_LABELS: Record<PublicTokenStatus["status"], string> = {
  waiting: "Waiting in Queue",
  called: "Your Turn — Please Proceed",
  done: "Completed",
  skipped: "Skipped",
  cancelled: "Cancelled",
  no_show: "No-Show",
};

export function PublicTokenTrackerPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const [token, setToken] = useState<PublicTokenStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<ApiErrorPayload | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getSoundAlertsEnabled(true),
  );
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>(() => getNotificationPermissionState());
  const [browserAlertsEnabled, setBrowserAlertsState] = useState<boolean>(() =>
    getBrowserAlertsEnabled(),
  );
  const [showBlockedHelp, setShowBlockedHelp] = useState<boolean>(
    () => getNotificationPermissionState() === "denied",
  );

  const prevSnapshotRef = useRef<{
    status?: PublicTokenStatus["status"];
    position?: number | null;
    notifiedAt?: string | null;
  } | null>(null);

  const triggerTurnAlerts = useCallback(
    (title: string, body: string, tag: string) => {
      if (soundEnabled) {
        void playTurnChime();
      }
      showBrowserNotification(title, body, tag);
    },
    [soundEnabled],
  );

  const fetchToken = useCallback(
    async (manual = false) => {
      if (!publicId) return;
      if (manual) {
        setIsRefreshing(true);
      }
      try {
        const res = await publicQueueApi.getPublicToken(publicId);
        const nextToken = res.data.token;
        const prev = prevSnapshotRef.current;

        if (prev) {
          if (prev.status !== "called" && nextToken.status === "called") {
            triggerTurnAlerts(
              `Token #${nextToken.tokenNumber} Called`,
              `${nextToken.doctorName ? `${nextToken.doctorName} · ` : ""}Please proceed to the consultation room.`,
              `turn-called-${nextToken.publicId}`,
            );
          } else if (!prev.notifiedAt && nextToken.notifiedAt) {
            triggerTurnAlerts(
              `Clinic Notified Token #${nextToken.tokenNumber}`,
              `${nextToken.clinicName ?? "Clinic"} sent a turn alert. Please proceed now.`,
              `turn-notified-${nextToken.publicId}`,
            );
          } else if (
            nextToken.status === "waiting" &&
            nextToken.position === 1 &&
            prev.position !== 1
          ) {
            triggerTurnAlerts(
              `You're Next — Token #${nextToken.tokenNumber}`,
              "Please be ready near the consultation room.",
              `turn-next-${nextToken.publicId}`,
            );
          }
        } else if (nextToken.status === "called") {
          triggerTurnAlerts(
            `Token #${nextToken.tokenNumber} Is Being Called`,
            `${nextToken.doctorName ? `${nextToken.doctorName} · ` : ""}Please proceed to the consultation room.`,
            `turn-called-${nextToken.publicId}`,
          );
        }

        prevSnapshotRef.current = {
          status: nextToken.status,
          position: nextToken.position,
          notifiedAt: nextToken.notifiedAt,
        };
        setToken(nextToken);
        setError(null);
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
        if (manual) {
          setIsRefreshing(false);
        }
      }
    },
    [publicId, triggerTurnAlerts],
  );

  const toggleSoundAlerts = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundAlertsEnabled(next);
    if (next) {
      void playTurnChime();
      toast.success("Turn sound chime enabled");
    } else {
      toast.success("Turn sound chime muted");
    }
  };

  const toggleBrowserAlerts = async () => {
    if (browserAlertsEnabled) {
      setBrowserAlertsState(false);
      setBrowserAlertsEnabled(false);
      toast.success("Pop-up alerts disabled");
      return;
    }

    const permission = await requestBrowserNotificationPermission();
    setPermissionState(permission);
    if (permission === "granted") {
      setBrowserAlertsState(true);
      setShowBlockedHelp(false);
      showBrowserNotification(
        "Base92 Turn Alerts Enabled",
        "You will get a notification here as soon as your turn is ready.",
        "base92-alerts-enabled",
      );
      toast.success("Pop-up alerts enabled for your turn");
    } else if (permission === "unsupported") {
      setBrowserAlertsState(false);
      toast.info(
        "Pop-up alerts aren't supported on this browser — keep Sound On for turn chimes.",
      );
    } else {
      setBrowserAlertsState(false);
      setShowBlockedHelp(true);
      toast.error(
        "Browser notifications are blocked — see the steps below the button to allow them.",
      );
    }
  };

  useEffect(() => {
    const syncPermission = () => {
      const latest = getNotificationPermissionState();
      setPermissionState(latest);
      if (latest === "granted") {
        setShowBlockedHelp(false);
        setBrowserAlertsState(getBrowserAlertsEnabled());
      } else {
        setBrowserAlertsState(false);
        if (latest === "denied") {
          setShowBlockedHelp(true);
        }
      }
    };
    window.addEventListener("focus", syncPermission);
    return () => window.removeEventListener("focus", syncPermission);
  }, []);

  useEffect(() => {
    void fetchToken();
  }, [fetchToken]);

  const tokenStatus = token?.status;
  const isTerminal = tokenStatus
    ? TERMINAL_TOKEN_STATUSES.has(tokenStatus)
    : false;

  useEffect(() => {
    if (isTerminal) return;
    const timer = window.setInterval(() => {
      void fetchToken();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [fetchToken, isTerminal]);

  return (
    <main className="min-h-screen bg-[#f4f8f6] px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <img src={clinicCrossUrl} alt="Base92" className="h-8 w-8" />
          <span className="text-lg font-bold text-[#1e3f35]">
            Base92 · Live Token Status
          </span>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : error ? (
          <Card>
            <CardContent className="p-6 space-y-4">
              <ApiErrorBanner error={error} />
              <Button variant="outline" onClick={() => void fetchToken()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          token && (
            <>
              {token.status === "called" && (
                <NotificationBanner
                  tone="turn"
                  title={`It's Your Turn! Token #${token.tokenNumber}`}
                  description={
                    token.notifiedAt
                      ? `Turn alert sent at ${formatTime(token.notifiedAt)} · Please head to ${token.doctorName ?? "the consultation room"}.`
                      : `Please head to ${token.doctorName ?? "the doctor's consultation room"} now.`
                  }
                />
              )}

              {token.status === "waiting" && token.position === 1 && (
                <NotificationBanner
                  tone="info"
                  title="You Are Next in Line"
                  description={`Keep this page open${token.doctorName ? ` for ${token.doctorName}` : ""} — you will be called next.`}
                />
              )}

              {token.status === "waiting" &&
                token.queueStatus === "paused" && (
                  <NotificationBanner
                    tone="warning"
                    title="Queue Temporarily Paused"
                    description="The doctor has paused consultations briefly. Your token stays active."
                  />
                )}

              <Card className="border-[#dce7e2] text-center">
                <CardHeader>
                  {token.clinicName && (
                    <div className="mb-1 space-y-0.5 text-center">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        {token.clinicName}
                      </p>
                      {token.doctorName && (
                        <p className="text-xs text-muted-foreground">
                          {token.doctorName}
                          {token.specialization
                            ? ` · ${token.specialization}`
                            : ""}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="flex justify-center">
                    <Badge variant={token.status}>
                      {TOKEN_STATUS_LABELS[token.status]}
                    </Badge>
                  </div>
                  <CardTitle className="pt-3 text-5xl font-extrabold tabular-nums text-[#1e3f35]">
                    #{token.tokenNumber}
                  </CardTitle>
                  <CardDescription>
                    {token.status === "done"
                      ? "Visit completed · No longer in the queue"
                      : isTerminal
                        ? "Token closed · No longer in the active queue"
                        : "Auto-refreshes every 10 seconds"}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {!isTerminal && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          type="button"
                          variant={soundEnabled ? "secondary" : "outline"}
                          size="sm"
                          onClick={toggleSoundAlerts}
                        >
                          {soundEnabled ? (
                            <Volume2 className="size-3.5 text-[#1f5e48]" />
                          ) : (
                            <VolumeX className="size-3.5" />
                          )}
                          {soundEnabled ? "Sound On" : "Sound Off"}
                        </Button>
                        {permissionState !== "unsupported" && (
                          <Button
                            type="button"
                            variant={browserAlertsEnabled ? "secondary" : "outline"}
                            size="sm"
                            onClick={() => void toggleBrowserAlerts()}
                          >
                            {browserAlertsEnabled ? (
                              <Bell className="size-3.5 text-[#1f5e48]" />
                            ) : (
                              <BellOff className="size-3.5" />
                            )}
                            {browserAlertsEnabled
                              ? "Pop-up Alerts On"
                              : permissionState === "denied"
                                ? "Pop-up Alerts Blocked"
                                : "Turn On Pop-up Alerts"}
                          </Button>
                        )}
                      </div>

                      {!browserAlertsEnabled && permissionState === "default" && (
                        <p className="text-xs text-muted-foreground">
                          Tap <span className="font-medium text-[#1e3f35]">Turn On Pop-up Alerts</span> and choose{" "}
                          <span className="font-medium text-[#1e3f35]">Allow</span> when your browser asks.
                        </p>
                      )}

                      {permissionState === "unsupported" && (
                        <p className="text-xs text-muted-foreground">
                          Pop-up alerts aren&apos;t supported in this mobile browser — keep{" "}
                          <span className="font-medium text-[#1e3f35]">Sound On</span> or check your email for your turn.
                        </p>
                      )}

                      {showBlockedHelp && permissionState === "denied" && (
                        <div className="rounded-xl border border-[#f3d49b] bg-[#fef9ee] px-3.5 py-2.5 text-left text-xs text-[#7a4b0b] space-y-1">
                          <p className="font-semibold">
                            Browser notifications are currently blocked
                          </p>
                          <p>
                            <span className="font-medium">Desktop (Chrome / Edge):</span>{" "}
                            Click the lock/settings icon to the left of the website address → set{" "}
                            <span className="font-medium">Notifications</span> to{" "}
                            <span className="font-medium">Allow</span> → reload this page.
                          </p>
                          <p>
                            <span className="font-medium">Mobile (Android Chrome):</span>{" "}
                            Tap the lock/tune icon in the address bar →{" "}
                            <span className="font-medium">Permissions → Notifications → Allow</span>.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {token.status === "waiting" &&
                    typeof token.position === "number" && (
                      <div className="rounded-xl bg-[#f4f8f6] p-4">
                        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="size-3.5" />
                          Current Position in Queue
                        </p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                          #{token.position}
                        </p>
                      </div>
                    )}

                  {token.status === "called" && (
                    <div className="rounded-xl border border-[#b7e268] bg-[#f4fce3] p-4 text-sm font-medium text-[#1d3b14]">
                      <Activity className="mx-auto mb-1 size-5" />
                      Your token has been called. Please head to the doctor&apos;s
                      room.
                      {token.notifiedAt && (
                        <p className="mt-1 text-xs font-normal text-[#2c5e19]">
                          Alert dispatched at {formatTime(token.notifiedAt)}
                        </p>
                      )}
                    </div>
                  )}

                  {token.status === "done" && (
                    <div className="rounded-xl border border-[#b9e2cf] bg-[#e5f5ed] p-4 text-sm text-[#1f5e48]">
                      <CheckCircle2 className="mx-auto mb-1.5 size-5" />
                      <p className="font-semibold">Consultation Completed</p>
                      <p className="mt-1 text-xs">
                        Your visit is finished and token #{token.tokenNumber} has
                        been removed from the active queue.
                      </p>
                    </div>
                  )}

                  {(token.status === "skipped" ||
                    token.status === "cancelled" ||
                    token.status === "no_show") && (
                    <div className="rounded-xl border border-[#f3d49b] bg-[#fef9ee] p-4 text-sm text-[#7a4b0b]">
                      <AlertCircle className="mx-auto mb-1.5 size-5" />
                      <p className="font-semibold">
                        Token {TOKEN_STATUS_LABELS[token.status]}
                      </p>
                      <p className="mt-1 text-xs">
                        This token is no longer active in the queue. Please
                        contact reception if you need assistance.
                      </p>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isRefreshing}
                    onClick={() => void fetchToken(true)}
                  >
                    <RefreshCw
                      className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                    />
                    {isRefreshing ? "Refreshing..." : "Refresh Now"}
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
