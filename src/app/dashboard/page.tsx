import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, QrCode } from "lucide-react";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { generatePosterSvgDataUrl } from "@/lib/posters";
import { daysUntil, formatDate, isDeadlinePassed } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  ApplicationWithRelations,
  EventWithRelations,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function VolunteerDashboardPage() {
  const { user, profile } = await getCurrentUserProfile();
  const supabase = await createClient();

  const [{ data: eventsRaw }, { data: appsRaw }] = await Promise.all([
    supabase
      .from("events")
      .select("*, event_days(*), event_roles(*)")
      .in("status", ["open", "closed"])
      .order("registration_deadline", { ascending: true }),
    supabase
      .from("applications")
      .select(
        "*, events(*, event_days(*), event_roles(*)), assigned_role:event_roles(*)"
      )
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false }),
  ]);

  const events = (eventsRaw ?? []) as unknown as EventWithRelations[];
  const applications = (appsRaw ?? []) as unknown as ApplicationWithRelations[];
  const appByEventId = new Map(applications.map((a) => [a.event_id, a]));

  const appliedCount = applications.length;
  const acceptedCount = applications.filter((a) => a.status === "accepted").length;
  const pendingCount = applications.filter((a) => a.status === "pending").length;
  const firstName =
    (profile?.full_name || user?.email || "Volunteer").split(" ")[0] ||
    "Volunteer";

  return (
    <div className="space-y-16 pb-12">
      {/* Editorial Greeting + Real-DB-Only Stat Tiles */}
      <section className="grid grid-cols-12 gap-6 border-b border-border pb-10 items-end">
        <div className="col-span-12 lg:col-span-7 space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Volunteer Desk / Overview
          </div>
          <h1 className="font-display text-4xl sm:text-6xl leading-[0.94] tracking-[-0.03em]">
            Welcome, {firstName}.
          </h1>
          <p className="text-sm text-muted-foreground max-w-lg">
            Review active production calls, manage pending shift applications, and
            access confirmed QR passes.
          </p>
        </div>

        {/* Counters shown ONLY when there are real DB records (> 0) */}
        {appliedCount > 0 && (
          <div className="col-span-12 lg:col-span-5 grid grid-cols-3 border border-border divide-x divide-border bg-card">
            <div className="p-4 sm:p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Applied
              </div>
              <div className="mt-2 font-display text-3xl sm:text-4xl tabular-nums">
                {appliedCount}
              </div>
            </div>
            {acceptedCount > 0 ? (
              <div className="p-4 sm:p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Accepted
                </div>
                <div className="mt-2 font-display text-3xl sm:text-4xl tabular-nums">
                  {acceptedCount}
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Accepted
                </div>
                <div className="mt-2 font-display text-3xl sm:text-4xl text-muted-foreground">
                  —
                </div>
              </div>
            )}
            {pendingCount > 0 ? (
              <div className="p-4 sm:p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Pending
                </div>
                <div className="mt-2 font-display text-3xl sm:text-4xl tabular-nums">
                  {pendingCount}
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Pending
                </div>
                <div className="mt-2 font-display text-3xl sm:text-4xl text-muted-foreground">
                  —
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 01 / Open Events Grid */}
      <section id="open-events" className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-baseline gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              01
            </span>
            <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em]">
              Open events
            </h2>
          </div>
          {events.filter((e) => e.status === "open").length > 0 && (
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {events.filter((e) => e.status === "open").length} Active
            </span>
          )}
        </div>

        {events.length === 0 ? (
          <div className="border border-border bg-card p-12 text-center">
            <p className="font-display text-2xl sm:text-3xl text-foreground">
              No open events right now. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            {events.map((event) => {
              const existingApp = appByEventId.get(event.id);
              const closed =
                event.status !== "open" ||
                isDeadlinePassed(event.registration_deadline);
              const posterSrc =
                event.poster_url ||
                generatePosterSvgDataUrl({
                  title: event.title,
                  type: event.type,
                  city: event.city,
                  venue: event.venue,
                });

              return (
                <article
                  key={event.id}
                  className="group col-span-12 sm:col-span-6 lg:col-span-4 editorial-surface flex flex-col justify-between"
                >
                  <div>
                    <Link
                      href={`/dashboard/events/${event.slug}`}
                      className="block relative aspect-[4/5] w-full overflow-hidden border-b border-border"
                    >
                      <Image
                        src={posterSrc}
                        alt={`${event.title} poster`}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover grayscale transition-[filter,transform] duration-700 ease-out group-hover:grayscale-0 group-hover:scale-[1.03]"
                        unoptimized
                      />
                    </Link>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                          {event.type.replace("_", " ")} / {event.city}
                        </span>
                        <StatusBadge status={closed ? "closed" : event.status} />
                      </div>

                      <h3 className="font-display text-2xl sm:text-3xl leading-tight tracking-[-0.02em]">
                        <Link
                          href={`/dashboard/events/${event.slug}`}
                          className="hover:underline underline-offset-4"
                        >
                          {event.title}
                        </Link>
                      </h3>

                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {event.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      {closed
                        ? "Closed"
                        : `${daysUntil(event.registration_deadline)}d remaining`}
                    </span>

                    {existingApp ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/applications/${existingApp.id}`}>
                          View Application <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant={closed ? "secondary" : "default"}>
                        <Link href={`/dashboard/events/${event.slug}`}>
                          {closed ? "Inspect" : "Apply"}{" "}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 02 / Vertical Application Timeline */}
      <section className="space-y-6">
        <div className="flex items-baseline gap-4 border-b border-border pb-4">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            02
          </span>
          <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em]">
            Application timeline
          </h2>
        </div>

        {applications.length === 0 ? (
          <div className="border border-border bg-card p-10">
            <p className="font-display text-2xl text-foreground">
              No applications submitted yet.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Select an open event above to submit your crew application.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 border-l border-border space-y-6 ml-2">
            {applications.map((app) => {
              const ev = app.events;
              return (
                <div
                  key={app.id}
                  className="relative editorial-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  {/* Timeline Node */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[29px] top-7 h-2 w-2 border border-foreground ${
                      app.status === "accepted" ? "bg-foreground" : "bg-background"
                    }`}
                  />

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge status={app.status} />
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Submitted {formatDate(app.created_at)}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl tracking-[-0.02em]">
                      {ev?.title ?? "Event Application"}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted-foreground">
                      <span>{ev?.venue}</span>
                      {app.assigned_role && (
                        <span className="text-foreground">
                          / Role: {app.assigned_role.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {app.status === "accepted" && (
                      <Button asChild size="sm">
                        <Link href={`/dashboard/applications/${app.id}`}>
                          <QrCode className="h-3.5 w-3.5" /> QR Pass
                        </Link>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/dashboard/applications/${app.id}`}>
                        Dossier <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
