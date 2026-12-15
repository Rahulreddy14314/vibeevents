import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QrCheckinClient } from "@/components/admin/qr-checkin-client";
import type {
  ApplicationWithRelations,
  AttendanceRow,
  EventWithRelations,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EventCheckinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: eventRaw } = await supabase
    .from("events")
    .select("*, event_days(*), event_roles(*)")
    .eq("id", id)
    .single();

  if (!eventRaw) notFound();
  const event = eventRaw as unknown as EventWithRelations;

  const { data: appsRaw } = await supabase
    .from("applications")
    .select("*, assigned_role:event_roles(*)")
    .eq("event_id", id)
    .eq("status", "accepted")
    .order("full_name", { ascending: true });

  const acceptedApps = (appsRaw ?? []) as unknown as ApplicationWithRelations[];
  const appIds = acceptedApps.map((a) => a.id);

  let attendanceRows: AttendanceRow[] = [];
  if (appIds.length > 0) {
    const { data: attRaw } = await supabase
      .from("attendance")
      .select("*")
      .in("application_id", appIds);
    attendanceRows = (attRaw ?? []) as AttendanceRow[];
  }

  return (
    <QrCheckinClient
      event={event}
      acceptedApps={acceptedApps}
      attendanceRows={attendanceRows}
    />
  );
}
