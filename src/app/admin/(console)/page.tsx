import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import {
  OverviewCharts,
  ReminderDispatchButton,
} from "@/components/admin/overview-charts";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [
    { data: events },
    { data: roles },
    { data: applications },
    { data: auditLogs },
  ] = await Promise.all([
    supabase.from("events").select("id, title, status").order("created_at"),
    supabase.from("event_roles").select("id, event_id, name, slots_total"),
    supabase
      .from("applications")
      .select("id, event_id, status, assigned_role_id, created_at"),
    supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const allEvents = events ?? [];
  const allRoles = roles ?? [];
  const allApps = applications ?? [];

  const totalApps = allApps.length;
  const pendingApps = allApps.filter((a) => a.status === "pending").length;
  const acceptedApps = allApps.filter((a) => a.status === "accepted").length;
  const totalSlots = allRoles.reduce((sum, r) => sum + r.slots_total, 0);
  const fillRate = totalSlots > 0 ? Math.round((acceptedApps / totalSlots) * 100) : 0;

  // Applications per day over last 7 days
  const dayMap = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    dayMap.set(d, 0);
  }
  for (const app of allApps) {
    const key = app.created_at.slice(0, 10);
    if (dayMap.has(key)) {
      dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
    }
  }
  const dailySeries = Array.from(dayMap.entries()).map(([date, count]) => ({
    date: date.slice(5),
    count,
  }));

  const funnelData = allEvents.map((ev) => {
    const evApps = allApps.filter((a) => a.event_id === ev.id);
    return {
      name: ev.title.split(" ").slice(0, 2).join(" "),
      pending: evApps.filter((a) => a.status === "pending").length,
      accepted: evApps.filter((a) => a.status === "accepted").length,
      waitlisted: evApps.filter((a) => a.status === "waitlisted").length,
      rejected: evApps.filter((a) => a.status === "rejected").length,
    };
  });

  const roleFillRows = allRoles.slice(0, 8).map((role) => {
    const filled = allApps.filter(
      (a) => a.status === "accepted" && a.assigned_role_id === role.id
    ).length;
    const evTitle =
      allEvents.find((e) => e.id === role.event_id)?.title ?? "Event";
    return {
      ...role,
      filled,
      eventTitle: evTitle,
      pct:
        role.slots_total > 0
          ? Math.min(100, Math.round((filled / role.slots_total) * 100))
          : 0,
    };
  });

  const kpis = [
    { label: "Events", value: allEvents.length, display: String(allEvents.length) },
    { label: "Applications", value: totalApps, display: String(totalApps) },
    { label: "Pending", value: pendingApps, display: String(pendingApps) },
    { label: "Accepted", value: acceptedApps, display: String(acceptedApps) },
    { label: "Fill Rate", value: fillRate, display: `${fillRate}%` },
  ].filter((k) => k.value > 0);

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            01 / Overview
          </span>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-[-0.03em]">
            Operations Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ReminderDispatchButton />
          <Button asChild size="sm">
            <Link href="/admin/events">
              Manage Events <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {allEvents.length === 0 ? (
        <div className="editorial-surface p-14 text-center space-y-5">
          <p className="font-display text-3xl sm:text-4xl text-foreground">
            Create your first event
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Publish a concert or convention with shift dates and crew roles to begin
            accepting student volunteer applications.
          </p>
          <Button asChild size="lg">
            <Link href="/admin/events">
              Create Event <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Real DB KPIs — hidden when zero */}
          {kpis.length > 0 && (
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-border divide-y sm:divide-y-0 sm:divide-x divide-border bg-card">
              {kpis.map((kpi) => (
                <div key={kpi.label} className="p-5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {kpi.label}
                  </div>
                  <div className="mt-2 font-display text-4xl tabular-nums text-foreground">
                    {kpi.display}
                  </div>
                </div>
              ))}
            </section>
          )}

          <OverviewCharts dailySeries={dailySeries} funnelData={funnelData} />

          {/* Role Fill Progress + Audit Activity */}
          <section className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-6 editorial-surface p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-display text-2xl tracking-[-0.02em]">
                  Role allocation
                </h2>
                <Link
                  href="/admin/applications"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
                >
                  Review Queue
                </Link>
              </div>
              <div className="space-y-4">
                {roleFillRows.map((r) => (
                  <div key={r.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-foreground">
                        {r.name}{" "}
                        <span className="text-muted-foreground">
                          / {r.eventTitle}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {r.filled} / {r.slots_total}
                      </span>
                    </div>
                    <div className="h-[3px] w-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-foreground transition-all duration-500"
                        style={{ width: `${r.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-12 lg:col-span-6 editorial-surface p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-display text-2xl tracking-[-0.02em]">
                  Recent activity
                </h2>
                <Link
                  href="/admin/audit"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
                >
                  Full Log
                </Link>
              </div>
              <div className="divide-y divide-border">
                {(auditLogs ?? []).length === 0 ? (
                  <p className="py-6 text-xs text-muted-foreground">
                    No activity recorded yet.
                  </p>
                ) : (
                  (auditLogs ?? []).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <span className="font-mono text-[11px] text-foreground">
                          {log.action}
                        </span>
                        <span className="ml-2 font-mono text-[10px] uppercase text-muted-foreground">
                          {log.entity}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
