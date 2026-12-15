import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Check, Clock, Minus, Pause, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ApplicationStatus, EventStatus } from "@/types/database";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-border bg-transparent text-foreground",
        accepted: "border-foreground bg-foreground text-background",
        pending: "border-foreground/50 bg-transparent text-foreground",
        waitlisted: "border-dashed border-foreground/60 bg-transparent text-foreground",
        rejected:
          "border-border bg-transparent text-muted-foreground line-through",
        withdrawn:
          "border-dotted border-border bg-transparent text-muted-foreground line-through",
        open: "border-foreground bg-foreground text-background",
        draft: "border-dashed border-foreground/50 bg-transparent text-muted-foreground",
        closed:
          "border-border bg-transparent text-muted-foreground line-through",
        completed: "border-foreground/40 bg-muted text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUS_ICONS: Record<
  ApplicationStatus | EventStatus,
  React.ComponentType<{ className?: string }>
> = {
  accepted: Check,
  open: Check,
  pending: Clock,
  draft: Clock,
  waitlisted: Pause,
  rejected: X,
  closed: X,
  withdrawn: Minus,
  completed: Check,
};

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus | EventStatus;
  className?: string;
}) {
  const Icon = STATUS_ICONS[status];
  return (
    <Badge variant={status} className={className}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}
