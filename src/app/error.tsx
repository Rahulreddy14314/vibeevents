"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="editorial-surface max-w-md w-full p-8 sm:p-10 space-y-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          System Notice
        </div>
        <h1 className="font-display text-4xl leading-[0.95] tracking-[-0.03em]">
          Unable to load view.
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          An unexpected error interrupted rendering. Retry to reload this view.
        </p>
        <Button type="button" onClick={reset} className="w-full">
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </Button>
      </div>
    </main>
  );
}
