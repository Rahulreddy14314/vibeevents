import { createClient } from "@/lib/supabase/server";
import { ApplicationsTableClient } from "@/components/admin/applications-table-client";
import type {
  ApplicationWithRelations,
  EventWithRelations,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminApplicationsPage() {
  const supabase = await createClient();

  const [{ data: apps }, { data: events }] = await Promise.all([
    supabase
      .from("applications")
      .select(
        "*, events(id, title, slug, event_roles(*), event_days(*)), assigned_role:event_roles(*), application_days(*, event_days(*))"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("events")
      .select("*, event_days(*), event_roles(*)")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <ApplicationsTableClient
      applications={(apps ?? []) as unknown as ApplicationWithRelations[]}
      events={(events ?? []) as unknown as EventWithRelations[]}
    />
  );
}
