import { createClient } from "@/lib/supabase/server";
import { EventBuilderClient } from "@/components/admin/event-builder-client";
import type { EventWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*, event_days(*), event_roles(*)")
    .order("created_at", { ascending: false });

  return (
    <EventBuilderClient
      initialEvents={(data ?? []) as unknown as EventWithRelations[]}
    />
  );
}
