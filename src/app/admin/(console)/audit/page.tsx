import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  const supabase = await createClient();

  const [{ data: logs }, { data: profiles }] = await Promise.all([
    supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6 pb-12">
      <div className="border-b border-border pb-6">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          05 / Security Trail
        </span>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-[-0.03em]">
          Audit log
        </h1>
      </div>

      <div className="editorial-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-background font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5 font-medium">Action</th>
                <th className="px-5 py-3.5 font-medium">Actor</th>
                <th className="px-5 py-3.5 font-medium">Entity</th>
                <th className="px-5 py-3.5 font-medium">Metadata</th>
                <th className="px-5 py-3.5 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(logs ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    No audit entries recorded
                  </td>
                </tr>
              ) : (
                (logs ?? []).map((entry) => {
                  const actor = entry.actor_id
                    ? profileMap.get(entry.actor_id)
                    : null;
                  return (
                    <tr key={entry.id} className="hover:bg-muted/50">
                      <td className="px-5 py-3.5 font-mono text-xs text-foreground">
                        {entry.action}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {actor ? (
                          <div>
                            <div className="font-medium">{actor.full_name}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {actor.email}
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono text-[10px] uppercase text-muted-foreground">
                            System
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">
                        {entry.entity}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                        {JSON.stringify(entry.meta)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[10px] text-muted-foreground">
                        {formatDate(entry.created_at, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
