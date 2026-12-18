"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import type { EventWithRelations } from "@/types/database";
import { APP_CONFIG } from "@/lib/config";
import { generatePosterSvgDataUrl } from "@/lib/posters";
import { formatDate } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CustomCursor } from "@/components/shared/custom-cursor";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/radix-controls";

const HOW_IT_WORKS_STEPS = [
  {
    index: "01",
    title: "Select a production",
    description:
      "Review live concerts and comic conventions. Inspect shift call times, venue access, and department capacities before applying.",
  },
  {
    index: "02",
    title: "Submit credentials",
    description:
      "Complete the six-stage dossier with shift availability, ranked department preferences, and private college and government identification.",
  },
  {
    index: "03",
    title: "Check in at gate",
    description:
      "Once confirmed by production leads, receive your assigned department, confirmed call times, and a QR pass for gate scanning.",
  },
];

const FAQS = [
  {
    q: "Is prior festival volunteering required?",
    a: "No. First-time student volunteers are placed across registration, ticketing, and crowd operations with a pre-shift briefing from department leads.",
  },
  {
    q: "Can I volunteer for individual days of a multi-day event?",
    a: "Yes. You select the exact dates you are available inside the application, and organisers confirm shifts around your schedule.",
  },
  {
    q: "Why are College and Government IDs requested?",
    a: "Large venues and backstage zones require verified credentialing. Files are stored in a private bucket accessible only to you and authorised event organisers.",
  },
  {
    q: "Can I edit or withdraw an application after submission?",
    a: "While your status remains pending and before the registration deadline closes, you can edit your details or withdraw directly from your application view.",
  },
];

export function LandingShowcase({
  events,
  isLoggedIn,
}: {
  events: EventWithRelations[];
  isLoggedIn: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pinnedHowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Line-by-line text mask reveal
      gsap.utils.toArray<HTMLElement>(".reveal-line").forEach((el, idx) => {
        gsap.fromTo(
          el,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            delay: Math.min(idx * 0.08, 0.35),
            ease: "power4.out",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      // Clip-path image reveal for event posters
      gsap.utils.toArray<HTMLElement>(".clip-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: "inset(100% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.9,
            ease: "power4.out",
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              once: true,
            },
          }
        );
      });

      // Pinned left column on "How it works" for desktop
      if (pinnedHowRef.current && window.innerWidth >= 1024) {
        ScrollTrigger.create({
          trigger: pinnedHowRef.current,
          start: "top 120px",
          end: "bottom 75%",
          pin: ".how-pin-left",
          pinSpacing: false,
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, [events.length]);

  const openEvents = events.filter((e) => e.status === "open");
  const totalRolesOpen = openEvents.reduce(
    (sum, ev) =>
      sum + (ev.event_roles ?? []).reduce((s, r) => s + r.slots_total, 0),
    0
  );

  const marqueeSource =
    events.length > 0
      ? events.map((e) => e.title.toUpperCase())
      : ["CONCERTS", "COMIC CONVENTIONS", "BACKSTAGE CREW", "STAGE OPERATIONS"];

  return (
    <div ref={rootRef} className="relative min-h-screen">
      <CustomCursor />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-4 sm:px-8">
          <BrandLogo href="/" showTag />

          <nav className="hidden md:flex items-center gap-8 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <a href="#events" className="hover:text-foreground transition-colors">
              01 / Events
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              02 / Process
            </a>
            <a href="#faq" className="hover:text-foreground transition-colors">
              03 / FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLoggedIn ? (
              <Button asChild size="sm">
                <Link href="/dashboard">
                  Dashboard <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/signup">Apply</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Full-Viewport Typographic Hero */}
      <section className="relative flex min-h-[calc(100vh-65px)] flex-col justify-between border-b border-border px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto w-full max-w-[1400px] grid grid-cols-12 gap-4 items-start">
          <div className="col-span-12 sm:col-span-6 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Edition 2026 / Student Crew Operations
          </div>
          {openEvents.length > 0 && (
            <div className="col-span-12 sm:col-span-6 sm:text-right font-mono text-[10px] uppercase tracking-[0.18em] text-foreground">
              {openEvents.length} Open {openEvents.length === 1 ? "Production" : "Productions"}
              {totalRolesOpen > 0 ? ` — ${totalRolesOpen} Crew Positions` : ""}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-[1400px] my-auto py-12">
          <div className="mb-6 flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[2px] border border-border bg-[#0B0B0B]">
              <Image
                src="/logo.jpg"
                alt={`${APP_CONFIG.name} emblem`}
                fill
                sizes="56px"
                className="object-cover scale-[1.08]"
                priority
              />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Official Crew Operations / Hyderabad
            </span>
          </div>
          <div className="overflow-hidden">
            <h1 className="reveal-line font-display text-[clamp(3.75rem,14.5vw,13.75rem)] leading-[0.86] tracking-[-0.04em] text-foreground">
              {APP_CONFIG.name}
            </h1>
          </div>

          <div className="mt-10 grid grid-cols-12 gap-6 items-end border-t border-border pt-8">
            <div className="col-span-12 lg:col-span-7 overflow-hidden">
              <p className="reveal-line text-lg sm:text-2xl font-normal leading-snug text-foreground max-w-2xl">
                {APP_CONFIG.tagline}
              </p>
            </div>
            <div className="col-span-12 lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
              <Button asChild size="lg">
                <Link href={isLoggedIn ? "/dashboard" : "/signup"}>
                  Apply as Volunteer <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href="#events">View Schedule</a>
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1400px] flex items-center justify-between pt-4">
          <a
            href="#events"
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowDown className="h-3.5 w-3.5" /> Scroll to index
          </a>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {APP_CONFIG.supportCity}
          </span>
        </div>
      </section>

      {/* Slow Outlined Marquee */}
      <div className="overflow-hidden border-b border-border py-5">
        <div className="animate-marquee flex items-center gap-10">
          {[...marqueeSource, ...marqueeSource, ...marqueeSource].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="flex items-center gap-10 font-display text-3xl sm:text-5xl tracking-[-0.02em]"
            >
              <span className="outlined-text">{item}</span>
              <span className="font-mono text-xs text-muted-foreground">/</span>
            </span>
          ))}
        </div>
      </div>

      {/* 01 / Upcoming Events */}
      <section id="events" className="border-b border-border px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid grid-cols-12 gap-6 border-b border-border pb-10 items-end">
            <div className="col-span-12 sm:col-span-3">
              <span className="font-display text-6xl sm:text-8xl leading-none tracking-[-0.04em] text-muted-foreground">
                01
              </span>
            </div>
            <div className="col-span-12 sm:col-span-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Section 01 / Live Roster
                </div>
                <h2 className="mt-2 font-display text-4xl sm:text-6xl leading-[0.95] tracking-[-0.03em]">
                  Upcoming events
                </h2>
              </div>
              {openEvents.length > 0 && (
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {openEvents.length} Active {openEvents.length === 1 ? "Listing" : "Listings"}
                </div>
              )}
            </div>
          </div>

          {events.length === 0 ? (
            <div className="py-24 text-center border-b border-border">
              <p className="font-display text-3xl sm:text-4xl text-foreground">
                No open events right now. Check back soon.
              </p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                New productions are published directly to this index
              </p>
            </div>
          ) : (
            <div className="mt-14 space-y-16">
              {/* Poster Gallery Grid (grayscale until hover -> true colours) */}
              <div className="grid grid-cols-12 gap-6">
                {events.map((event) => {
                  const posterSrc =
                    event.poster_url ||
                    generatePosterSvgDataUrl({
                      title: event.title,
                      type: event.type,
                      city: event.city,
                      venue: event.venue,
                    });
                  const firstDay = [...(event.event_days ?? [])].sort((a, b) =>
                    a.day_date.localeCompare(b.day_date)
                  )[0];

                  return (
                    <Link
                      key={event.id}
                      href={`/dashboard/events/${event.slug}`}
                      className="group col-span-12 sm:col-span-6 lg:col-span-3 block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground"
                    >
                      <div className="clip-reveal relative aspect-[3/4] w-full overflow-hidden border border-border bg-card">
                        <Image
                          src={posterSrc}
                          alt={`${event.title} poster`}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover grayscale transition-[filter,transform] duration-700 ease-out group-hover:grayscale-0 group-hover:scale-[1.03]"
                          unoptimized
                        />
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-2 border-b border-border pb-3">
                        <span className="font-display text-2xl leading-tight text-foreground">
                          {event.title}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                      </div>
                      <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        <span>{event.city}</span>
                        <span>
                          {firstDay
                            ? formatDate(firstDay.day_date)
                            : formatDate(event.registration_deadline)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Editorial Rows: title · date · venue · roles open · arrow */}
              <div className="border-t border-border">
                <div className="hidden md:grid grid-cols-12 gap-4 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground border-b border-border">
                  <div className="col-span-4">Event</div>
                  <div className="col-span-2">Date</div>
                  <div className="col-span-3">Venue</div>
                  <div className="col-span-2">Roles Open</div>
                  <div className="col-span-1 text-right">Action</div>
                </div>

                {events.map((event) => {
                  const firstDay = [...(event.event_days ?? [])].sort((a, b) =>
                    a.day_date.localeCompare(b.day_date)
                  )[0];
                  const roleCount = event.event_roles?.length ?? 0;

                  return (
                    <Link
                      key={`row-${event.id}`}
                      href={`/dashboard/events/${event.slug}`}
                      className="group grid grid-cols-12 gap-3 md:gap-4 items-center border-b border-border py-5 transition-colors hover:bg-muted/50 px-2 -mx-2"
                    >
                      <div className="col-span-12 md:col-span-4 font-display text-2xl sm:text-3xl tracking-[-0.02em] text-foreground">
                        {event.title}
                      </div>
                      <div className="col-span-6 md:col-span-2 font-mono text-xs text-muted-foreground">
                        {firstDay
                          ? formatDate(firstDay.day_date)
                          : formatDate(event.registration_deadline)}
                      </div>
                      <div className="col-span-6 md:col-span-3 text-sm text-muted-foreground">
                        {event.venue}, {event.city}
                      </div>
                      <div className="col-span-8 md:col-span-2 font-mono text-xs uppercase tracking-[0.12em] text-foreground">
                        {roleCount} {roleCount === 1 ? "Department" : "Departments"}
                      </div>
                      <div className="col-span-4 md:col-span-1 flex justify-end">
                        <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 02 / How It Works */}
      <section
        id="how-it-works"
        ref={pinnedHowRef}
        className="border-b border-border px-4 py-20 sm:px-8 sm:py-28"
      >
        <div className="mx-auto max-w-[1400px] grid grid-cols-12 gap-8">
          <div className="col-span-12 lg:col-span-5">
            <div className="how-pin-left space-y-4">
              <span className="font-display text-6xl sm:text-8xl leading-none tracking-[-0.04em] text-muted-foreground block">
                02
              </span>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Section 02 / Protocol
              </div>
              <h2 className="font-display text-4xl sm:text-6xl leading-[0.95] tracking-[-0.03em]">
                How it works
              </h2>
              <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
                Three steps from campus registration to backstage shift check-in.
              </p>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-7 divide-y divide-border border-t border-b border-border">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.index}
                className="py-10 grid grid-cols-12 gap-4 items-start"
              >
                <div className="col-span-3 sm:col-span-2 font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground pt-2">
                  {item.index}
                </div>
                <div className="col-span-9 sm:col-span-10 space-y-3">
                  <h3 className="font-display text-3xl sm:text-4xl tracking-[-0.02em] text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground max-w-xl">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / FAQ Accordion */}
      <section id="faq" className="border-b border-border px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-[1400px] grid grid-cols-12 gap-8">
          <div className="col-span-12 lg:col-span-5 space-y-4">
            <span className="font-display text-6xl sm:text-8xl leading-none tracking-[-0.04em] text-muted-foreground block">
              03
            </span>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Section 03 / Reference
            </div>
            <h2 className="font-display text-4xl sm:text-6xl leading-[0.95] tracking-[-0.03em]">
              Questions
            </h2>
          </div>

          <div className="col-span-12 lg:col-span-7 border-t border-border">
            <Accordion type="single" collapsible>
              {FAQS.map((faq, idx) => (
                <AccordionItem key={faq.q} value={`faq-${idx}`}>
                  <AccordionTrigger>{faq.q}</AccordionTrigger>
                  <AccordionContent>{faq.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Giant Wordmark Footer */}
      <footer className="px-4 pt-16 pb-10 sm:px-8">
        <div className="mx-auto max-w-[1400px] space-y-12">
          <div className="grid grid-cols-12 gap-6 items-start">
            <div className="col-span-12 md:col-span-6 space-y-3">
              <BrandLogo href="/" showTag />
              <p className="text-sm text-muted-foreground max-w-sm">
                {APP_CONFIG.description}
              </p>
            </div>
            <div className="col-span-12 md:col-span-6 flex flex-wrap md:justify-end gap-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <Link href="/login" className="hover:text-foreground transition-colors">
                Volunteer Sign In
              </Link>
              <Link href="/signup" className="hover:text-foreground transition-colors">
                Volunteer Registration
              </Link>
              <Link href="/admin/login" className="hover:text-foreground transition-colors">
                Organiser Access
              </Link>
            </div>
          </div>

          <div className="border-t border-border pt-6 overflow-hidden">
            <div className="font-display text-[clamp(3.2rem,14vw,13.5rem)] leading-[0.84] tracking-[-0.04em] text-foreground select-none">
              {APP_CONFIG.name}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <span>© {new Date().getFullYear()} {APP_CONFIG.name}</span>
              <span>{APP_CONFIG.contactEmail}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
