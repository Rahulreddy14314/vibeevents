import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function VolunteersDirectoryPage() {
  const supabase = await createClient();

  const [{ data: profiles }, { data: applications }, { data: attendance }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "volunteer")
        .order("created_at", { ascending: false }),
      supabase
        .from("applications")
        .select("id, user_id, status, college, year_of_study, events(title)"),
      supabase.from("attendance").select("application_id, checked_in_at"),
    ]);

  const checkedInAppIds = new Set(
    (attendance ?? [])
      .filter((a) => Boolean(a.checked_in_at))
      .map((a) => a.application_id)
  );

  const rows = (profiles ?? []).map((p) => {
    const userApps = (applications ?? []).filter((a) => a.user_id === p.id);
    const accepted = userApps.filter((a) => a.status === "accepted");
    const attended = accepted.filter((a) => checkedInAppIds.has(a.id)).length;
    const attendanceRate =
      accepted.length > 0 ? Math.round((attended / accepted.length) * 100) : null;

    return {
      ...p,
      apps: userApps,
      acceptedCount: accepted.length,
      attendanceRate,
      college: userApps[0]?.college ?? "—",
    };
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="border-b border-border pb-6">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          04 / Directory
        </span>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-[-0.03em]">
          Volunteers{rows.length > 0 ? ` (${rows.length})` : ""}
        </h1>
      </div>

      <div className="editorial-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-background font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5 font-medium">Volunteer</th>
                <th className="px-5 py-3.5 font-medium">College</th>
                <th className="px-5 py-3.5 font-medium">Applications</th>
                <th className="px-5 py-3.5 font-medium">Accepted</th>
                <th className="px-5 py-3.5 font-medium">Attendance</th>
                <th className="px-5 py-3.5 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    No registered volunteers yet
                  </td>
                </tr>
              ) : (
                rows.map((v) => (
                  <tr key={v.id} className="hover:bg-muted/50">
                    <td className="px-5 py-4">
                      <div className="font-medium text-foreground">
                        {v.full_name || "Unnamed"}
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {v.email}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {v.college}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {v.apps.length === 0 ? (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            None
                          </span>
                        ) : (
                          v.apps.map((a) => (
                            <span
                              key={a.id}
                              className="inline-flex items-center gap-1.5 border border-border px-2 py-0.5 text-[11px]"
                            >
                              {(a.events as unknown as { title: string } | null)
                                ?.title ?? "Event"}
                              <StatusBadge status={a.status} className="scale-90" />
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-foreground">
                      {v.acceptedCount > 0 ? v.acceptedCount : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-foreground">
                      {v.attendanceRate !== null ? `${v.attendanceRate}%` : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-[10px] text-muted-foreground">
                      {formatDate(v.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
