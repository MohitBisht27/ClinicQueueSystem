import { Building2, MapPin, Phone } from "lucide-react";
import clinicCrossUrl from "@/assets/clinic.svg";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ClinicProfile } from "@/types/dashboard.types";

interface ClinicIdentityCardProps {
  clinic: ClinicProfile;
  compact?: boolean;
}

export function ClinicIdentityCard({
  clinic,
  compact = false,
}: ClinicIdentityCardProps) {
  return (
    <Card className="overflow-hidden border-[#dce7e2] bg-gradient-to-br from-white via-[#fbfdfc] to-[#eef5f2]">
      <CardContent className={compact ? "p-5 pt-5" : "p-6 pt-6"}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Badge variant="open" className="text-[11px]">
                <Building2 className="size-3" />
                Clinic #{clinic.id}
              </Badge>
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Medical Center
              </span>
            </div>

            <h2 className="text-xl font-bold tracking-tight text-[#1e3f35] sm:text-2xl">
              {clinic.name}
            </h2>

            <div className="flex flex-col gap-1.5 pt-1 text-sm text-[#426358]">
              <div className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-primary" />
                <span>{clinic.phone}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{clinic.address}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start rounded-2xl border border-[#dce8e3] bg-white/90 px-4 py-3 shadow-xs">
            <img
              src={clinicCrossUrl}
              alt="Q92 medical cross emblem"
              className="h-10 w-10 object-contain"
            />
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Q92
              </p>
              <p className="text-xs text-muted-foreground">Care Flow Desk</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
