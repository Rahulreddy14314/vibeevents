import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
  showTag = false,
}: {
  href?: string;
  className?: string;
  showTag?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-baseline gap-3 group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground",
        className
      )}
    >
      <span className="font-display text-2xl tracking-[-0.03em] text-foreground">
        {APP_CONFIG.name}
      </span>
      {showTag && (
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Crew Operations
        </span>
      )}
    </Link>
  );
}
