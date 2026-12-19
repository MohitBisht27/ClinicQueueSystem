import { useEffect, useState } from "react";
import { Copy, ExternalLink, Printer, Tv } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import clinicCrossUrl from "@/assets/clinic.svg";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { QueueListItem } from "@/types/dashboard.types";

interface QrCodeDialogProps {
  queue: QueueListItem | null;
  clinicName?: string;
  onClose: () => void;
}

export function QrCodeDialog({ queue, clinicName, onClose }: QrCodeDialogProps) {
  const [posterPreview, setPosterPreview] = useState(false);

  useEffect(() => {
    const clearPrintClass = () => {
      document.body.classList.remove("printing-qr-poster");
    };
    window.addEventListener("afterprint", clearPrintClass);
    return () => {
      window.removeEventListener("afterprint", clearPrintClass);
      clearPrintClass();
    };
  }, []);

  if (!queue) return null;

  const joinUrl = `${window.location.origin}/q/${queue.publicId}`;
  const displayUrl = `${window.location.origin}/display/${queue.publicId}`;

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error("Unable to copy link automatically");
    }
  };

  const handlePrintPoster = () => {
    document.body.classList.add("printing-qr-poster");
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove("printing-qr-poster");
    }, 1000);
  };

  return (
    <>
      <Modal
        open={Boolean(queue)}
        onClose={onClose}
        title={`Queue QR & Poster — ${queue.doctorName}`}
        description={`${queue.specialization} · ${queue.queueDate}`}
        maxWidthClass="max-w-lg"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex w-full items-center justify-between rounded-xl border border-[#dce7e2] bg-[#f8fbfa] px-3 py-2 text-xs">
            <span className="font-medium text-[#1e3f35]">
              {posterPreview
                ? "Waiting-Room Poster Layout"
                : "Quick QR & Share Links"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setPosterPreview((prev) => !prev)}
            >
              {posterPreview ? "Standard View" : "Preview Print Poster"}
            </Button>
          </div>

          {posterPreview ? (
            <div className="w-full rounded-2xl border-2 border-[#1f5e48] bg-white p-5 text-center shadow-xs">
              <div className="flex items-center justify-center gap-2">
                <img src={clinicCrossUrl} alt="Clinic logo" className="h-6 w-6" />
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {clinicName || "Q92 Clinic Queue"}
                </span>
              </div>
              <h3 className="mt-2 text-lg font-extrabold text-[#1e3f35]">
                Scan to Join Today&apos;s Queue
              </h3>
              <p className="text-xs font-medium text-[#355449]">
                {queue.doctorName} · {queue.specialization} ({queue.queueDate})
              </p>

              <div className="my-4 inline-flex rounded-2xl border border-[#dce7e2] bg-white p-4">
                <QRCodeSVG
                  value={joinUrl}
                  size={170}
                  level="M"
                  fgColor="#1e3f35"
                  bgColor="#ffffff"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f4f8f6] p-3 text-left text-[11px] text-[#244b3e]">
                <div>
                  <p className="font-bold text-[#1f5e48]">1. Scan QR</p>
                  <p>Point phone camera at code</p>
                </div>
                <div>
                  <p className="font-bold text-[#1f5e48]">2. Check In</p>
                  <p>Enter name &amp; phone</p>
                </div>
                <div>
                  <p className="font-bold text-[#1f5e48]">3. Track Live</p>
                  <p>Get turn alerts on screen</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {clinicName && (
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {clinicName}
                </p>
              )}

              <div className="rounded-2xl border border-[#dce7e2] bg-white p-5 shadow-xs">
                <QRCodeSVG
                  value={joinUrl}
                  size={196}
                  level="M"
                  fgColor="#1e3f35"
                  bgColor="#ffffff"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Patients can scan this QR code with their phone camera to join
                today&apos;s queue and track their live token position.
              </p>

              <div className="w-full space-y-2 text-left text-xs">
                <div className="rounded-xl border border-border bg-[#f4f8f6] px-3 py-2 break-all text-[#244b3e]">
                  <span className="mr-1.5 font-semibold text-[#1e3f35]">
                    Join URL:
                  </span>
                  {joinUrl}
                </div>
                <div className="rounded-xl border border-border bg-[#f4f8f6] px-3 py-2 break-all text-[#244b3e]">
                  <span className="mr-1.5 font-semibold text-[#1e3f35]">
                    TV Display:
                  </span>
                  {displayUrl}
                </div>
              </div>
            </>
          )}

          <div className="flex w-full flex-wrap gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => void handleCopy(joinUrl, "Patient join link")}
            >
              <Copy className="size-4" />
              Copy Join Link
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={handlePrintPoster}
            >
              <Printer className="size-4" />
              Print Poster
            </Button>
            <div className="grid w-full grid-cols-2 gap-2">
              <Button asChild type="button" variant="outline">
                <a href={joinUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" />
                  Patient Join
                </a>
              </Button>
              <Button asChild type="button" variant="default">
                <a href={displayUrl} target="_blank" rel="noreferrer">
                  <Tv className="size-4" />
                  Open TV Display
                </a>
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Dedicated full-page printable waiting-room QR poster */}
      <div className="qr-print-poster hidden">
        <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-3xl border-4 border-[#1f5e48] bg-white p-10 text-center">
          <div className="flex items-center gap-3">
            <img src={clinicCrossUrl} alt="Q92" className="h-10 w-10" />
            <span className="text-lg font-extrabold uppercase tracking-widest text-[#1f5e48]">
              {clinicName || "Clinic Queue System"}
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-black tracking-tight text-[#1e3f35]">
            Scan to Join the Queue
          </h1>
          <p className="mt-2 text-base font-semibold text-[#355449]">
            {queue.doctorName} · {queue.specialization}
          </p>
          <p className="mt-0.5 text-sm text-[#687f77]">
            Queue Date: {queue.queueDate}
          </p>

          <div className="my-8 rounded-3xl border-2 border-[#dce7e2] bg-white p-6">
            <QRCodeSVG
              value={joinUrl}
              size={256}
              level="H"
              fgColor="#1e3f35"
              bgColor="#ffffff"
            />
          </div>

          <div className="grid w-full grid-cols-3 gap-4 rounded-2xl border border-[#dce7e2] bg-[#f4f8f6] p-5 text-left text-sm text-[#1e3f35]">
            <div>
              <p className="font-bold text-[#1f5e48]">1. Scan QR Code</p>
              <p className="mt-1 text-xs text-[#4b675c]">
                Open your phone camera and scan the code above.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#1f5e48]">2. Check In</p>
              <p className="mt-1 text-xs text-[#4b675c]">
                Enter your name, phone, and optional email for alerts.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#1f5e48]">3. Track Live</p>
              <p className="mt-1 text-xs text-[#4b675c]">
                Watch your token position update automatically.
              </p>
            </div>
          </div>

          <p className="mt-6 text-xs text-[#687f77] break-all">
            Direct link: <span className="font-semibold text-[#1e3f35]">{joinUrl}</span>
          </p>
        </div>
      </div>
    </>
  );
}
