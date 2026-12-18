"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  sendApplicationAcceptedEmail,
  sendApplicationRejectedEmail,
  sendApplicationWaitlistedEmail,
} from "@/lib/email";
import { formatDate, formatTime, sanitizeText } from "@/lib/utils";
import { adminReviewSchema, eventFormSchema } from "@/lib/validations";
import type { EventStatus } from "@/types/database";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    throw new Error("Admin privileges required");
  }
  return { supabase, user, profile };
}

export async function upsertEventAction(payload: unknown) {
  try {
    const { supabase, user } = await requireAdmin();
    const parsed = eventFormSchema.safeParse(payload);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid event fields" };
    }
    const data = parsed.data;

    const eventPayload = {
      title: sanitizeText(data.title),
      slug: sanitizeText(data.slug),
      type: data.type,
      tagline: sanitizeText(data.tagline),
      description: sanitizeText(data.description),
      venue: sanitizeText(data.venue),
      city: sanitizeText(data.city),
      venue_map_url: data.venue_map_url || "",
      perks: data.perks.map(sanitizeText),
      poster_url: data.poster_url || "",
      banner_url: data.banner_url || "",
      accent_color: data.accent_color,
      registration_deadline: new Date(data.registration_deadline).toISOString(),
      status: data.status,
    };

    let eventId = data.id;

    if (eventId) {
      const { error } = await supabase
        .from("events")
        .update(eventPayload)
        .eq("id", eventId);
      if (error) return { error: error.message };
    } else {
      const { data: created, error } = await supabase
        .from("events")
        .insert(eventPayload)
        .select("id")
        .single();
      if (error || !created) return { error: error?.message ?? "Failed to create event" };
      eventId = created.id;
    }

    // Sync event days: update existing by id, insert new, delete removed
    const { data: existingDays } = await supabase
      .from("event_days")
      .select("id")
      .eq("event_id", eventId);
    const keepDayIds = new Set(data.days.map((d) => d.id).filter(Boolean));
    const toDeleteDays = (existingDays ?? [])
      .map((d) => d.id)
      .filter((id) => !keepDayIds.has(id));
    if (toDeleteDays.length > 0) {
      await supabase.from("event_days").delete().in("id", toDeleteDays);
    }

    for (const day of data.days) {
      if (day.id) {
        await supabase
          .from("event_days")
          .update({
            day_date: day.day_date,
            label: sanitizeText(day.label),
            start_time: day.start_time,
            end_time: day.end_time,
            call_time: day.call_time,
          })
          .eq("id", day.id);
      } else {
        await supabase.from("event_days").insert({
          event_id: eventId,
          day_date: day.day_date,
          label: sanitizeText(day.label),
          start_time: day.start_time,
          end_time: day.end_time,
          call_time: day.call_time,
        });
      }
    }

    // Sync event roles
    const { data: existingRoles } = await supabase
      .from("event_roles")
      .select("id")
      .eq("event_id", eventId);
    const keepRoleIds = new Set(data.roles.map((r) => r.id).filter(Boolean));
    const toDeleteRoles = (existingRoles ?? [])
      .map((r) => r.id)
      .filter((id) => !keepRoleIds.has(id));
    if (toDeleteRoles.length > 0) {
      await supabase.from("event_roles").delete().in("id", toDeleteRoles);
    }

    for (const role of data.roles) {
      if (role.id) {
        await supabase
          .from("event_roles")
          .update({
            name: sanitizeText(role.name),
            description: sanitizeText(role.description),
            slots_total: role.slots_total,
          })
          .eq("id", role.id);
      } else {
        await supabase.from("event_roles").insert({
          event_id: eventId,
          name: sanitizeText(role.name),
          description: sanitizeText(role.description),
          slots_total: role.slots_total,
        });
      }
    }

    await supabase.from("audit_log").insert({
      actor_id: user.id,
      action: data.id ? "event.updated" : "event.created",
      entity: "event",
      entity_id: eventId,
      meta: { title: eventPayload.title, status: eventPayload.status },
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/admin/events");
    return { eventId };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save event" };
  }
}

export async function updateEventStatusAction(eventId: string, status: EventStatus) {
  try {
    const { supabase, user } = await requireAdmin();
    const { error } = await supabase
      .from("events")
      .update({ status })
      .eq("id", eventId);
    if (error) return { error: error.message };

    await supabase.from("audit_log").insert({
      actor_id: user.id,
      action: "event.status_changed",
      entity: "event",
      entity_id: eventId,
      meta: { status },
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/admin/events");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed" };
  }
}

export async function reviewApplicationAction(payload: unknown) {
  try {
    const { supabase, user } = await requireAdmin();
    const parsed = adminReviewSchema.safeParse(payload);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid review input" };
    }
    const input = parsed.data;

    const { data: app, error: fetchErr } = await supabase
      .from("applications")
      .select(
        "*, events(id, title, venue, city), assigned_role:event_roles(id, name), application_days(*, event_days(*))"
      )
      .eq("id", input.applicationId)
      .single();

    if (fetchErr || !app) return { error: "Application not found" };

    if (input.status === "accepted" && !input.assigned_role_id) {
      return { error: "Assign a crew role before accepting an application." };
    }

    const { error: updateErr } = await supabase
      .from("applications")
      .update({
        status: input.status,
        assigned_role_id: input.assigned_role_id ?? null,
        admin_notes: sanitizeText(input.admin_notes),
        admin_message: sanitizeText(input.admin_message),
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", input.applicationId);

    if (updateErr) return { error: updateErr.message };

    // Update per-day confirm/decline statuses
    for (const dayItem of input.day_statuses) {
      await supabase
        .from("application_days")
        .update({ status: dayItem.status })
        .eq("application_id", input.applicationId)
        .eq("event_day_id", dayItem.event_day_id);
    }

    // Fetch updated role name & event info for transactional email
    let assignedRoleName = "Festival Crew";
    if (input.assigned_role_id) {
      const { data: roleRow } = await supabase
        .from("event_roles")
        .select("name")
        .eq("id", input.assigned_role_id)
        .single();
      if (roleRow) assignedRoleName = roleRow.name;
    }

    const eventInfo = app.events as unknown as {
      title: string;
      venue: string;
      city: string;
    } | null;

    const appDays = (app.application_days ?? []) as unknown as Array<{
      event_day_id: string;
      status: string;
      event_days: {
        label: string;
        day_date: string;
        call_time: string;
      } | null;
    }>;

    const dayStatusMap = new Map(
      input.day_statuses.map((d) => [d.event_day_id, d.status])
    );

    const confirmedDayStrings = appDays
      .filter((d) => (dayStatusMap.get(d.event_day_id) ?? d.status) === "confirmed")
      .map((d) =>
        d.event_days
          ? `${d.event_days.label} (${formatDate(d.event_days.day_date)} • Call ${formatTime(d.event_days.call_time)})`
          : d.event_day_id
      );

    try {
      if (input.status === "accepted") {
        await sendApplicationAcceptedEmail({
          to: app.email,
          volunteerName: app.full_name,
          eventTitle: eventInfo?.title ?? "RapidCrew Event",
          roleName: assignedRoleName,
          confirmedDays: confirmedDayStrings,
          venue: `${eventInfo?.venue ?? ""}, ${eventInfo?.city ?? ""}`,
          applicationId: app.id,
          adminMessage: input.admin_message || undefined,
        });
      } else if (input.status === "waitlisted") {
        await sendApplicationWaitlistedEmail({
          to: app.email,
          volunteerName: app.full_name,
          eventTitle: eventInfo?.title ?? "RapidCrew Event",
          applicationId: app.id,
          adminMessage: input.admin_message || undefined,
        });
      } else if (input.status === "rejected") {
        await sendApplicationRejectedEmail({
          to: app.email,
          volunteerName: app.full_name,
          eventTitle: eventInfo?.title ?? "RapidCrew Event",
          adminMessage: input.admin_message || undefined,
        });
      }
    } catch (emailErr) {
      console.error("Transactional email error:", emailErr);
    }

    revalidatePath("/admin");
    revalidatePath("/admin/applications");
    revalidatePath(`/dashboard/applications/${input.applicationId}`);
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Review failed" };
  }
}

export async function bulkUpdateApplicationsAction(
  applicationIds: string[],
  status: "accepted" | "waitlisted" | "rejected"
) {
  try {
    const { supabase, user } = await requireAdmin();
    if (!applicationIds.length) return { error: "Select at least one application" };

    const { data: apps, error } = await supabase
      .from("applications")
      .select("id, full_name, email, preferred_role_ids, event_id, events(title, venue, city)")
      .in("id", applicationIds);

    if (error || !apps) return { error: error?.message ?? "Applications not found" };

    for (const app of apps) {
      const assignedRoleId =
        status === "accepted" ? (app.preferred_role_ids?.[0] ?? null) : null;

      await supabase
        .from("applications")
        .update({
          status,
          assigned_role_id: assignedRoleId,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", app.id);

      if (status === "accepted") {
        await supabase
          .from("application_days")
          .update({ status: "confirmed" })
          .eq("application_id", app.id);
      }

      const ev = app.events as unknown as {
        title: string;
        venue: string;
        city: string;
      } | null;

      try {
        if (status === "accepted") {
          await sendApplicationAcceptedEmail({
            to: app.email,
            volunteerName: app.full_name,
            eventTitle: ev?.title ?? "RapidCrew Event",
            roleName: "Assigned Crew",
            confirmedDays: [],
            venue: `${ev?.venue ?? ""}, ${ev?.city ?? ""}`,
            applicationId: app.id,
          });
        } else if (status === "waitlisted") {
          await sendApplicationWaitlistedEmail({
            to: app.email,
            volunteerName: app.full_name,
            eventTitle: ev?.title ?? "RapidCrew Event",
            applicationId: app.id,
          });
        } else if (status === "rejected") {
          await sendApplicationRejectedEmail({
            to: app.email,
            volunteerName: app.full_name,
            eventTitle: ev?.title ?? "RapidCrew Event",
          });
        }
      } catch (e) {
        console.error("Bulk email error:", e);
      }
    }

    await supabase.from("audit_log").insert({
      actor_id: user.id,
      action: `applications.bulk_${status}`,
      entity: "application",
      meta: { count: apps.length, ids: applicationIds },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/applications");
    return { count: apps.length };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Bulk update failed" };
  }
}

export async function recordAttendanceAction({
  applicationId,
  eventId,
  eventDayId,
  mode,
}: {
  applicationId: string;
  eventId: string;
  eventDayId: string;
  mode: "check_in" | "check_out";
}) {
  try {
    const { supabase, user } = await requireAdmin();

    const { data: app } = await supabase
      .from("applications")
      .select("id, full_name, status, event_id, assigned_role:event_roles(name)")
      .eq("id", applicationId)
      .single();

    if (!app) return { error: "Pass not found." };
    if (app.event_id !== eventId) {
      return { error: "This QR pass belongs to a different event." };
    }
    if (app.status !== "accepted") {
      return { error: `Volunteer status is '${app.status}', not accepted.` };
    }

    const { data: existing } = await supabase
      .from("attendance")
      .select("*")
      .eq("application_id", applicationId)
      .eq("event_day_id", eventDayId)
      .maybeSingle();

    const now = new Date().toISOString();

    if (mode === "check_in") {
      if (existing?.checked_in_at) {
        return {
          already: true,
          volunteerName: app.full_name,
          roleName:
            (app.assigned_role as unknown as { name: string } | null)?.name ?? "Crew",
          message: `${app.full_name} is already checked in.`,
        };
      }
      if (existing) {
        await supabase
          .from("attendance")
          .update({ checked_in_at: now })
          .eq("id", existing.id);
      } else {
        await supabase.from("attendance").insert({
          application_id: applicationId,
          event_day_id: eventDayId,
          checked_in_at: now,
        });
      }
    } else {
      if (!existing?.checked_in_at) {
        return { error: `${app.full_name} has not checked in for this shift yet.` };
      }
      await supabase
        .from("attendance")
        .update({ checked_out_at: now })
        .eq("id", existing.id);
    }

    await supabase.from("audit_log").insert({
      actor_id: user.id,
      action: mode === "check_in" ? "attendance.checked_in" : "attendance.checked_out",
      entity: "attendance",
      entity_id: applicationId,
      meta: { event_id: eventId, event_day_id: eventDayId },
    });

    revalidatePath(`/admin/events/${eventId}/checkin`);
    return {
      ok: true,
      volunteerName: app.full_name,
      roleName:
        (app.assigned_role as unknown as { name: string } | null)?.name ?? "Crew",
      message:
        mode === "check_in"
          ? `Checked in ${app.full_name}`
          : `Checked out ${app.full_name}`,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Attendance update failed" };
  }
}

export async function getAdminSignedIdUrls(applicationId: string) {
  const { user } = await requireAdmin();
  if (!user) return { collegeIdUrl: null, govtIdUrl: null };
  const adminClient = createAdminClient();
  const { data: app } = await adminClient
    .from("applications")
    .select("college_id_url, govt_id_url")
    .eq("id", applicationId)
    .single();
  if (!app) return { collegeIdUrl: null, govtIdUrl: null };

  const [cRes, gRes] = await Promise.all([
    app.college_id_url && !app.college_id_url.startsWith("seed/")
      ? adminClient.storage.from("ids").createSignedUrl(app.college_id_url, 60 * 15)
      : Promise.resolve({ data: null }),
    app.govt_id_url && !app.govt_id_url.startsWith("seed/")
      ? adminClient.storage.from("ids").createSignedUrl(app.govt_id_url, 60 * 15)
      : Promise.resolve({ data: null }),
  ]);

  return {
    collegeIdUrl: cRes.data?.signedUrl ?? null,
    govtIdUrl: gRes.data?.signedUrl ?? null,
  };
}
