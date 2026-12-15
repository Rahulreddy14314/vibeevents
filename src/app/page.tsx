import { createClient } from "@/lib/supabase/server";
import { LandingShowcase } from "@/components/landing/landing-showcase";
import type { EventWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let events: EventWithRelations[] = [];
  let isLoggedIn = false;

  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      isLoggedIn = Boolean(user);

      const { data } = await supabase
        .from("events")
        .select("*, event_days(*), event_roles(*)")
        .in("status", ["open", "closed"])
        .order("registration_deadline", { ascending: true });

      if (data) {
        events = data as unknown as EventWithRelations[];
      }
    }
  } catch {
    // Render empty DB state cleanly when Supabase is not yet connected
  }

  return <LandingShowcase events={events} isLoggedIn={isLoggedIn} />;
}
