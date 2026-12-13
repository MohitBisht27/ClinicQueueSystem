import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  children: ReactNode;
  className?: string;
}

export function AuthShell({ children, className }: AuthShellProps) {
  return (
    <main className="min-h-screen w-full bg-white sm:bg-gradient-to-br sm:from-[#eef5f2] sm:via-[#f6faf8] sm:to-[#e2eeea] flex items-stretch sm:items-center justify-center sm:p-6 lg:p-10">
      <div
        className={cn(
          "relative w-full min-h-screen sm:min-h-0 sm:max-w-[430px] bg-white sm:rounded-[28px] sm:shadow-[0_24px_60px_-15px_rgba(20,65,52,0.18)] sm:border sm:border-[#e3ece8] overflow-hidden flex flex-col",
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}
