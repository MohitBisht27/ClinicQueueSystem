import { AlertCircle } from "lucide-react";
import type { ApiErrorPayload } from "@/types/auth.types";

interface ApiErrorBannerProps {
  error: ApiErrorPayload | null;
}

export function ApiErrorBanner({ error }: ApiErrorBannerProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <div className="space-y-1">
        <p className="font-medium leading-snug">{error.message}</p>
        {error.errors.length > 0 && (
          <ul className="list-disc pl-4 text-xs space-y-0.5 text-destructive/90">
            {error.errors.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
