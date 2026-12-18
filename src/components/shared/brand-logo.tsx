import Image from "next/image";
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
        "inline-flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground",
        className
      )}
    >
      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[2px] border border-border bg-[#0B0B0B]">
        <Image
          src="/logo.jpg"
          alt={`${APP_CONFIG.name} logo`}
          fill
          sizes="40px"
          className="object-cover scale-[1.08]"
          priority
        />
      </span>
      <span className="inline-flex items-baseline gap-2.5">
        <span className="font-display text-2xl tracking-[-0.03em] text-foreground">
          {APP_CONFIG.name}
        </span>
        {showTag && (
          <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Hyderabad
          </span>
        )}
      </span>
    </Link>
  );
}
