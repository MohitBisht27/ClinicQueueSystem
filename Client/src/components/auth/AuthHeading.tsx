import leafSprig from "@/assets/leaf-sprig.jpg";
import { cn } from "@/lib/utils";

interface AuthHeadingProps {
  title: string;
  subtitle: string;
  className?: string;
}

export function AuthHeading({ title, subtitle, className }: AuthHeadingProps) {
  return (
    <div className={cn("relative text-center", className)}>
      <img
        src={leafSprig}
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-7 -top-3 w-24 sm:w-28 h-auto object-contain mix-blend-multiply opacity-95"
      />
      <h1 className="text-[28px] sm:text-3xl font-bold tracking-tight text-[#244b3e]">
        {title}
      </h1>
      <p className="mt-1.5 text-sm font-medium text-[#547569]">{subtitle}</p>
    </div>
  );
}
