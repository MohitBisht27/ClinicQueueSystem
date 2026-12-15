import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border bg-white text-foreground",
        open: "border-[#b9e2cf] bg-[#e5f5ed] text-[#1f5e48]",
        paused: "border-[#f3d49b] bg-[#fef6e6] text-[#945a0c]",
        closed: "border-border bg-[#f2f4f3] text-muted-foreground",
        waiting: "border-[#cfe3fa] bg-[#edf5fe] text-[#1e508b]",
        called: "border-[#c7df75] bg-[#d8f377] text-[#1d3b14]",
        priority: "border-[#f7c5b4] bg-[#fdeae3] text-[#a33819]",
        done: "border-[#b9e2cf] bg-[#e5f5ed] text-[#1f5e48]",
        skipped: "border-[#f3d49b] bg-[#fef6e6] text-[#945a0c]",
        cancelled: "border-border bg-[#f2f4f3] text-muted-foreground",
        no_show: "border-[#f5c2c7] bg-[#fdecef] text-[#9b222f]",
        live: "border-[#b7e268] bg-[#cbf57a] text-[#132c0f] font-semibold",
        inactive: "border-[#f5c2c7] bg-[#fdecef] text-[#9b222f]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { Badge, badgeVariants };
