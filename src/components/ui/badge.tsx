import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "default" | "muted" | "warning" | "danger" | "success" | "outline";

const toneClasses: Record<BadgeTone, string> = {
  default: "border-transparent bg-primary text-primary-foreground",
  muted: "border-transparent bg-muted text-muted-foreground",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  danger:
    "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  success:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  outline: "border-border bg-background text-muted-foreground",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "muted", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
