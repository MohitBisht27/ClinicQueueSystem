import { getAvatarTone, getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface InitialAvatarProps {
  name: string;
  seed?: string | number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-12 w-12 text-base",
} as const;

export function InitialAvatar({
  name,
  seed,
  size = "md",
  className,
}: InitialAvatarProps) {
  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight",
        SIZE_CLASSES[size],
        getAvatarTone(seed ?? name),
        className,
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
