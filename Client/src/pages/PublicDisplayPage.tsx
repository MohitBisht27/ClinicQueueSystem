import { useCallback, useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  RefreshCw,
  Stethoscope,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useParams } from "react-router-dom";
import { extractApiError } from "@/api/axios";
import { publicQueueApi } from "@/api/publicQueue.api";
import clinicCrossUrl from "@/assets/clinic.svg";
import { ApiErrorBanner } from "@/components/auth/ApiErrorBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getSoundAlertsEnabled,
  playTurnChime,
  setSoundAlertsEnabled,
} from "@/lib/alerts";
import { formatTime } from "@/lib/formatters";
import type { ApiErrorPayload } from "@/types/auth.types";
import type { PublicQueueDisplayBoard } from "@/types/dashboard.types";

const TV_POLL_INTERVAL_MS = 6_000;

export function PublicDisplayPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const [board, setBoard] = useState<PublicQueueDisplayBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiErrorPayload | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getSoundAlertsEnabled(true),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    formatTime(new Date().toISOString()),
  );

  const prevServedTokenRef = useRef<number | null | undefined>(undefined);

  const fetchBoard = useCallback(async () => {
    if (!publicId) return;
    try {
      const res = await publicQueueApi.getPublicQueueDisplay(publicId);
      const nextBoard = res.data;
      const nextServed = nextBoard.nowServing?.tokenNumber ?? null;

      if (
        prevServedTokenRef.current !== undefined &&
        nextServed !== null &&
        nextServed !== prevServedTokenRef.current &&
        soundEnabled
      ) {
        void playTurnChime();
      }

      prevServedTokenRef.current = nextServed;
      setBoard(nextBoard);
      setError(null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [publicId, soundEnabled]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchBoard();
    }, TV_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [fetchBoard]);

  useEffect(() => {
    const clockTimer = window.setInterval(() => {
      setClockText(formatTime(new Date().toISOString()));
    }, 15_000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundAlertsEnabled(next);
    if (next) {
      void playTurnChime();
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  if (loading && !board) {
    return (
      <main className="min-h-screen bg-[#0d211b] p-8 text-white">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-20 w-full bg-[#17352c]" />
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 lg:col-span-7 bg-[#17352c]" />
            <Skeleton className="h-96 lg:col-span-5 bg-[#17352c]" />
          </div>
        </div>
      </main>
    );
  }

  if (error && !board) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d211b] p-6 text-white">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#244c40] bg-[#132e26] p-6">
          <h1 className="text-xl font-bold">Waiting-Room Display Unavailable</h1>
          <ApiErrorBanner error={error} />
          <Button variant="secondary" onClick={() => void fetchBoard()}>
            <RefreshCw className="size-4" />
            Retry
          </Button>
        </div>
      </main>
    );
  }

  if (!board) return null;

  const { queue, nowServing, upNext } = board;
  const joinUrl = `${window.location.origin}/q/${queue.publicId}`;

  return (
    <main className="flex min-h-screen flex-col justify-between bg-[#0d211b] p-5 text-white sm:p-8 lg:p-10">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
        {/* Top Clinic Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#21483c] bg-[#122b23] px-5 py-4">
          <div className="flex items-center gap-3.5">
            <img
              src={clinicCrossUrl}
              alt="Base92"
              className="h-10 w-10 rounded-xl bg-white p-1.5"
            />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {queue.clinicName}
              </h1>
              <p className="flex items-center gap-2 text-xs text-[#a5c7ba] sm:text-sm">
                <Stethoscope className="size-4 text-[#9fd95b]" />
                <span>
                  {queue.doctorName} · {queue.specialization}
                </span>
                <span className="text-[#568171]">|</span>
                <span>{queue.queueDate}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant={queue.status} className="uppercase tracking-wider">
              Queue {queue.status}
            </Badge>
            <span className="rounded-xl border border-[#234d40] bg-[#0e231c] px-3 py-1.5 text-sm font-semibold tabular-nums text-[#d6ebe2]">
              {clockText} IST
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleSound}
              aria-label={soundEnabled ? "Mute chime" : "Enable chime"}
              className="border-[#2a594a] bg-[#143128] text-white hover:bg-[#1b4135] hover:text-white"
            >
              {soundEnabled ? (
                <Volume2 className="size-4 text-[#9fd95b]" />
              ) : (
                <VolumeX className="size-4 text-[#8baea0]" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="border-[#2a594a] bg-[#143128] text-white hover:bg-[#1b4135] hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </Button>
          </div>
        </header>

        {queue.status !== "open" && (
          <div className="rounded-2xl border border-[#f3d49b]/40 bg-[#463414] px-5 py-3 text-center text-sm font-medium text-[#fde6ba]">
            This queue is currently <strong className="uppercase">{queue.status}</strong>.
            {queue.status === "paused"
              ? " Consultations will resume shortly — please stay seated."
              : " Consultations have concluded for today."}
          </div>
        )}

        {/* TV Split Grid: Now Serving + Up Next */}
        <section className="grid flex-1 gap-6 lg:grid-cols-12">
          {/* Now Serving Panel */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#245243] bg-gradient-to-br from-[#143228] to-[#0f261e] p-8 text-center lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#9fd95b]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#9fd95b]">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#9fd95b]" />
                Now Serving
              </span>
              {nowServing?.isPriority && (
                <Badge variant="priority">Priority Token</Badge>
              )}
            </div>

            <div className="my-8 flex flex-col items-center justify-center">
              <p className="text-8xl font-black tracking-tight tabular-nums text-white sm:text-9xl lg:text-[10rem] lg:leading-none">
                {nowServing ? `#${nowServing.tokenNumber}` : "—"}
              </p>
              <p className="mt-5 text-base font-medium text-[#b9d9cc] sm:text-xl">
                {nowServing
                  ? `Please proceed to ${queue.doctorName}'s consultation room`
                  : queue.waitingCount > 0
                    ? "Waiting for doctor to call the next patient"
                    : "No active consultation right now"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[#224a3d] pt-4 text-xs text-[#91b7a8] sm:text-sm">
              {nowServing?.calledAt && (
                <span>Called at {formatTime(nowServing.calledAt)}</span>
              )}
              {nowServing?.notifiedAt && (
                <span>· Turn alert sent at {formatTime(nowServing.notifiedAt)}</span>
              )}
              {!nowServing && <span>Token updates automatically</span>}
            </div>
          </div>

          {/* Up Next & Walk-in QR Panel */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <div className="flex-1 rounded-3xl border border-[#21483c] bg-[#122b23] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Up Next
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1a3e33] px-3 py-1 text-xs font-semibold tabular-nums text-[#a8d8c6]">
                  <Users className="size-3.5" />
                  {queue.waitingCount} waiting
                </span>
              </div>

              {upNext.length === 0 ? (
                <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-[#244e41] bg-[#0e221b] text-sm text-[#89ae9f]">
                  No patients currently waiting in queue.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                  {upNext.map((item, idx) => (
                    <div
                      key={item.tokenNumber}
                      className={
                        idx === 0
                          ? "flex items-center justify-between rounded-2xl border border-[#9fd95b]/45 bg-[#193b2e] px-4 py-3.5"
                          : "flex items-center justify-between rounded-2xl border border-[#21473b] bg-[#0f241d] px-4 py-3.5"
                      }
                    >
                      <span className="text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                        #{item.tokenNumber}
                      </span>
                      <div className="flex flex-col items-end gap-1">
                        {idx === 0 && (
                          <span className="rounded-full bg-[#9fd95b] px-2 py-0.5 text-[10px] font-bold uppercase text-[#112912]">
                            Next
                          </span>
                        )}
                        {item.isPriority && (
                          <span className="rounded-full bg-[#fce8dc] px-2 py-0.5 text-[10px] font-semibold text-[#8a4320]">
                            Priority
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Walk-In QR Card */}
            <div className="flex items-center gap-4 rounded-3xl border border-[#21483c] bg-[#122b23] p-5">
              <div className="shrink-0 rounded-2xl bg-white p-2.5">
                <QRCodeSVG
                  value={joinUrl}
                  size={84}
                  level="M"
                  fgColor="#1e3f35"
                  bgColor="#ffffff"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-white">
                  Scan QR to Join Queue
                </p>
                <p className="text-xs text-[#9dc1b3]">
                  Check in from your phone and get live turn alerts without
                  crowding the desk.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7da395]">
          <span>
            Privacy-safe waiting-room screen — token numbers only, no patient
            personal data displayed.
          </span>
          <span>Auto-refreshes every 6 seconds</span>
        </footer>
      </div>
    </main>
  );
}
