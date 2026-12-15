import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { generatePosterSvgDataUrl } from "@/lib/posters";
import { formatDate, formatTime, isDeadlinePassed } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EventWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { user } = await getCurrentUserProfile();
  const supabase = await createClient();

  const { data: eventRaw } = await supabase
    .from("events")
    .select("*, event_days(*), event_roles(*)")
    .eq("slug", slug)
    .single();

  if (!eventRaw) {
    notFound();
  }

  const event = eventRaw as unknown as EventWithRelations;
  const sortedDays = [...(event.event_days ?? [])].sort((a, b) =>
    a.day_date.localeCompare(b.day_date)
  );

  const { data: existingApp } = user
    ? await supabase
        .from("applications")
        .select("id, status")
        .eq("event_id", event.id)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  const deadlinePassed = isDeadlinePassed(event.registration_deadline);
  const canApply = event.status === "open" && !deadlinePassed && !existingApp;

  const posterSrc =
    event.poster_url ||
    generatePosterSvgDataUrl({
      title: event.title,
      type: event.type,
      city: event.city,
      venue: event.venue,
    });

  return (
    <div className="space-y-12 pb-16">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
      </Link>

      {/* Editorial Event Header */}
      <section className="grid grid-cols-12 gap-8 border-b border-border pb-12 items-start">
        <div className="col-span-12 lg:col-span-4">
          <div className="group relative aspect-[3/4] w-full overflow-hidden border border-border bg-card">
            <Image
              src={posterSrc}
              alt={`${event.title} poster`}
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
              unoptimized
            />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {event.type.replace("_", " ")} / {event.city}
            </span>
            <StatusBadge status={deadlinePassed ? "closed" : event.status} />
          </div>

          <h1 className="font-display text-5xl sm:text-7xl leading-[0.92] tracking-[-0.03em]">
            {event.title}
          </h1>

          <p className="text-lg sm:text-xl text-foreground leading-snug max-w-2xl">
            {event.tagline}
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {event.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-border py-5 font-mono text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Venue
              </div>
              <div className="mt-1 text-foreground">
                {event.venue}, {event.city}
              </div>
              {event.venue_map_url && (
                <a
                  href={event.venue_map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground underline hover:text-foreground"
                >
                  Map <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Registration Deadline
              </div>
              <div className="mt-1 text-foreground">
                {formatDate(event.registration_deadline)}
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Duration
              </div>
              <div className="mt-1 text-foreground">
                {sortedDays.length} {sortedDays.length === 1 ? "Day" : "Days"}
              </div>
            </div>
          </div>

          <div className="pt-2">
            {existingApp ? (
              <Button asChild size="lg" variant="outline">
                <Link href={`/dashboard/applications/${existingApp.id}`}>
                  <Check className="h-4 w-4" />
                  Application ({existingApp.status}) — View Dossier
                </Link>
              </Button>
            ) : canApply ? (
              <Button asChild size="lg">
                <Link href={`/dashboard/events/${event.slug}/apply`}>
                  Apply as Volunteer <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button size="lg" disabled variant="secondary">
                Applications Closed
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* 01 Schedule + 02 Departments */}
      <section className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-6 space-y-6">
          <div className="border-b border-border pb-3 flex items-baseline gap-3">
            <span className="font-mono text-xs text-muted-foreground">01</span>
            <h2 className="font-display text-3xl tracking-[-0.02em]">
              Shift schedule
            </h2>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {sortedDays.map((day) => (
              <div
                key={day.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="font-medium text-foreground">{day.label}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {formatDate(day.day_date)}
                  </div>
                </div>
                <div className="font-mono text-xs text-muted-foreground sm:text-right">
                  <div>Call {formatTime(day.call_time)}</div>
                  <div>
                    {formatTime(day.start_time)} – {formatTime(day.end_time)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {event.perks?.length > 0 && (
            <div className="pt-4 space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Included Perks
              </div>
              <div className="flex flex-wrap gap-2">
                {event.perks.map((perk) => (
                  <span
                    key={perk}
                    className="rounded-[2px] border border-border px-3 py-1 font-mono text-[11px] text-foreground"
                  >
                    {perk}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="col-span-12 lg:col-span-6 space-y-6">
          <div className="border-b border-border pb-3 flex items-baseline gap-3">
            <span className="font-mono text-xs text-muted-foreground">02</span>
            <h2 className="font-display text-3xl tracking-[-0.02em]">
              Crew departments
            </h2>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {(event.event_roles ?? []).map((role) => (
              <div key={role.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">{role.name}</span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {role.slots_total} Slots
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {role.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
