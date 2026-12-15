export const getTodayClinicDate = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );

export const getInitials = (name: string): string => {
  const cleaned = name.replace(/^Dr\.?\s*/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
};

const AVATAR_TONES = [
  "bg-[#fce8dc] text-[#8a4320]",
  "bg-[#e6e4fb] text-[#4a3e94]",
  "bg-[#dff3fb] text-[#1c5e7a]",
  "bg-[#eaf6d8] text-[#3d6319]",
  "bg-[#f7e7ef] text-[#7a3153]",
] as const;

export const getAvatarTone = (seed: string | number): string => {
  const str = String(seed);
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
};

export const formatWaitDuration = (isoTimestamp: string): string => {
  const diffMs = Math.max(0, Date.now() - new Date(isoTimestamp).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "<1m";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
};

export const formatTime = (isoTimestamp: string | null): string => {
  if (!isoTimestamp) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(isoTimestamp));
};
