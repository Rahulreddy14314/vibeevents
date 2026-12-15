import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function SplitAuthLayout({
  eyebrow,
  statement,
  footnote,
  children,
}: {
  eyebrow: string;
  statement: string;
  footnote?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Statement Column */}
      <section className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-border p-6 sm:p-10 lg:p-14 flex flex-col justify-between bg-card">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <ThemeToggle />
        </div>

        <div className="py-12 lg:py-0 max-w-xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {eyebrow}
          </div>
          <h1 className="mt-4 font-display text-5xl sm:text-6xl xl:text-7xl leading-[0.92] tracking-[-0.03em] text-foreground">
            {statement}
          </h1>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3 w-3" /> Return to index
          </Link>
          {footnote && <span>{footnote}</span>}
        </div>
      </section>

      {/* Right Form Column */}
      <section className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}
