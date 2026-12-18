import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendCallTimeReminderEmail } from "@/lib/email";
import { formatTime } from "@/lib/utils";

// Trigger 24h call-time reminders for tomorrow's event_days (callable by Vercel Cron or Admin)
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Admin required" }, { status: 403 });
  }

  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

  const { data: days } = await supabase
    .from("event_days")
    .select("id, label, day_date, call_time, events(id, title, venue)")
    .eq("day_date", tomorrow);

  if (!days?.length) {
    return NextResponse.json({ sent: 0, message: "No shifts scheduled for tomorrow." });
  }

  let sent = 0;
  for (const day of days) {
    const { data: appDays } = await supabase
      .from("application_days")
      .select(
        "application_id, applications(id, full_name, email, status, assigned_role:event_roles(name))"
      )
      .eq("event_day_id", day.id)
      .eq("status", "confirmed");

    const ev = day.events as unknown as { title: string; venue: string } | null;

    for (const row of appDays ?? []) {
      const app = row.applications as unknown as {
        id: string;
        full_name: string;
        email: string;
        status: string;
        assigned_role: { name: string } | null;
      } | null;

      if (!app || app.status !== "accepted") continue;

      await sendCallTimeReminderEmail({
        to: app.email,
        volunteerName: app.full_name,
        eventTitle: ev?.title ?? "RapidCrew Event",
        dayLabel: day.label,
        callTime: formatTime(day.call_time),
        venue: ev?.venue ?? "",
        roleName: app.assigned_role?.name ?? "Festival Crew",
        applicationId: app.id,
      });
      sent += 1;
    }
  }

  return NextResponse.json({ sent });
}
