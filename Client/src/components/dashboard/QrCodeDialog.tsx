import { Copy, ExternalLink, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { QueueListItem } from "@/types/dashboard.types";

interface QrCodeDialogProps {
  queue: QueueListItem | null;
  clinicName?: string;
  onClose: () => void;
}

export function QrCodeDialog({ queue, clinicName, onClose }: QrCodeDialogProps) {
  if (!queue) return null;

  const joinUrl = `${window.location.origin}/q/${queue.publicId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success("Patient join link copied to clipboard");
    } catch {
      toast.error("Unable to copy link automatically");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={Boolean(queue)}
      onClose={onClose}
      title={`Queue QR — ${queue.doctorName}`}
      description={`${queue.specialization} · ${queue.queueDate}`}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        {clinicName && (
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {clinicName}
          </p>
        )}

        <div className="rounded-2xl border border-[#dce7e2] bg-white p-5 shadow-xs">
          <QRCodeSVG
            value={joinUrl}
            size={200}
            level="M"
            fgColor="#1e3f35"
            bgColor="#ffffff"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Patients can scan this QR code with their phone camera to join today&apos;s
          queue and track their live token position.
        </p>

        <div className="w-full rounded-xl border border-border bg-[#f4f8f6] px-3 py-2 text-left text-xs break-all text-[#244b3e]">
          {joinUrl}
        </div>

        <div className="flex w-full flex-wrap gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => void handleCopy()}
          >
            <Copy className="size-4" />
            Copy Link
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={handlePrint}
          >
            <Printer className="size-4" />
            Print
          </Button>
          <a
            href={joinUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full"
          >
            <Button type="button" variant="ghost" className="w-full">
              <ExternalLink className="size-4" />
              Open Patient Join Page
            </Button>
          </a>
        </div>
      </div>
    </Modal>
  );
}
