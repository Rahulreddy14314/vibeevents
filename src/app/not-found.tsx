import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="editorial-surface max-w-md w-full p-8 sm:p-10 space-y-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Error 404 / Not Found
        </div>
        <h1 className="font-display text-4xl sm:text-5xl leading-[0.95] tracking-[-0.03em]">
          Page not found.
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The requested dossier or production page is unavailable.
        </p>
        <Button asChild className="w-full">
          <Link href="/">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Index
          </Link>
        </Button>
      </div>
    </main>
  );
}
