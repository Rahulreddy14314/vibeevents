"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendApplicationReceivedEmail } from "@/lib/email";
import { isDeadlinePassed, sanitizeText } from "@/lib/utils";
import { fullApplicationSchema } from "@/lib/validations";

async function getClientIp() {
  const hdrs = await headers();
  return (
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "unknown"
  );
}

export async function submitApplicationAction(
  payload: unknown,
  editApplicationId?: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Please sign in to submit an application." };
  }

  const ip = await getClientIp();
  const limit = checkRateLimit(`apply:${user.id}:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return { error: "Too many submission attempts. Please wait a minute." };
  }

  const parsed = fullApplicationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please review all required fields.",
    };
  }

  const data = parsed.data;

  // Verify event exists, is open, and deadline hasn't passed
  const { data: event, error: eventErr } = await supabase
    .from("events")
    .select("id, slug, title, status, registration_deadline")
    .eq("id", data.event_id)
    .single();

  if (eventErr || !event) {
    return { error: "Event not found." };
  }
  if (event.status !== "open") {
    return { error: "Applications for this event are currently closed." };
  }
  if (isDeadlinePassed(event.registration_deadline)) {
    return { error: "The registration deadline for this event has passed." };
  }

  // Verify selected days and preferred roles belong to this event
  const { data: validDays } = await supabase
    .from("event_days")
    .select("id")
    .eq("event_id", event.id);
  const validDaySet = new Set((validDays ?? []).map((d) => d.id));
  const filteredDayIds = data.selected_day_ids.filter((id) => validDaySet.has(id));
  if (filteredDayIds.length === 0) {
    return { error: "Select at least one valid event day." };
  }

  const { data: validRoles } = await supabase
    .from("event_roles")
    .select("id")
    .eq("event_id", event.id);
  const validRoleSet = new Set((validRoles ?? []).map((r) => r.id));
  const filteredRoleIds = data.preferred_role_ids
    .filter((id) => validRoleSet.has(id))
    .slice(0, 3);
  if (filteredRoleIds.length === 0) {
    return { error: "Select at least one valid preferred role." };
  }

  // Ensure uploaded ID paths belong to the authenticated user
  if (
    !data.college_id_url.startsWith(`${user.id}/`) ||
    !data.govt_id_url.startsWith(`${user.id}/`)
  ) {
    return { error: "Invalid ID document reference. Please re-upload your IDs." };
  }

  const sanitizedFields = {
    full_name: sanitizeText(data.full_name),
    email: user.email || sanitizeText(data.email),
    phone: sanitizeText(data.phone),
    whatsapp: sanitizeText(data.whatsapp),
    dob: data.dob,
    gender: data.gender,
    college: sanitizeText(data.college),
    course: sanitizeText(data.course),
    year_of_study: data.year_of_study,
    roll_no: sanitizeText(data.roll_no),
    city: sanitizeText(data.city),
    emergency_name: sanitizeText(data.emergency_name),
    emergency_phone: sanitizeText(data.emergency_phone),
    emergency_relation: sanitizeText(data.emergency_relation),
    tshirt_size: data.tshirt_size,
    dietary: data.dietary,
    medical_notes: sanitizeText(data.medical_notes ?? ""),
    prior_experience: sanitizeText(data.prior_experience ?? ""),
    why_volunteer: sanitizeText(data.why_volunteer),
    skills: data.skills.map(sanitizeText),
    preferred_role_ids: filteredRoleIds,
    govt_id_url: data.govt_id_url,
    college_id_url: data.college_id_url,
    terms_accepted: true,
    acknowledgement_accepted: true,
    e_signature: sanitizeText(data.e_signature),
    ip_address: ip,
  };

  if (editApplicationId) {
    const { data: existing } = await supabase
      .from("applications")
      .select("id, user_id, status, event_id")
      .eq("id", editApplicationId)
      .single();

    if (!existing || existing.user_id !== user.id) {
      return { error: "Application not found." };
    }
    if (existing.status !== "pending") {
      return { error: "Only pending applications can be edited." };
    }

    const { error: updateErr } = await supabase
      .from("applications")
      .update(sanitizedFields)
      .eq("id", editApplicationId)
      .eq("user_id", user.id);

    if (updateErr) {
      return { error: updateErr.message };
    }

    await supabase
      .from("application_days")
      .delete()
      .eq("application_id", editApplicationId);

    await supabase.from("application_days").insert(
      filteredDayIds.map((dayId) => ({
        application_id: editApplicationId,
        event_day_id: dayId,
        status: "available" as const,
      }))
    );

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/applications/${editApplicationId}`);
    return { applicationId: editApplicationId };
  }

  // Block duplicate applications per event
  const { data: duplicate } = await supabase
    .from("applications")
    .select("id")
    .eq("event_id", event.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (duplicate) {
    return {
      error: "You have already applied for this event.",
      existingApplicationId: duplicate.id,
    };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("applications")
    .insert({
      ...sanitizedFields,
      event_id: event.id,
      user_id: user.id,
      assigned_role_id: null,
      accepted_at: null,
      admin_notes: "",
      admin_message: "",
      reviewed_by: null,
      reviewed_at: null,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return { error: insertErr?.message ?? "Could not save application." };
  }

  await supabase.from("application_days").insert(
    filteredDayIds.map((dayId) => ({
      application_id: inserted.id,
      event_day_id: dayId,
      status: "available" as const,
    }))
  );

  // Best-effort transactional confirmation email
  try {
    await sendApplicationReceivedEmail({
      to: sanitizedFields.email,
      volunteerName: sanitizedFields.full_name,
      eventTitle: event.title,
      applicationId: inserted.id,
    });
  } catch (err) {
    console.error("Failed to send application received email:", err);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/events/${event.slug}`);
  return { applicationId: inserted.id };
}

export async function withdrawApplicationAction(applicationId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Unauthorized" };

  const { data: app } = await supabase
    .from("applications")
    .select("id, user_id, status")
    .eq("id", applicationId)
    .single();

  if (!app || app.user_id !== user.id) {
    return { error: "Application not found." };
  }
  if (app.status !== "pending") {
    return { error: "Only pending applications can be withdrawn." };
  }

  const { error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/applications/${applicationId}`);
  return { ok: true };
}

export async function markNotificationReadAction(notificationId?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  if (notificationId) {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", notificationId)
      .eq("user_id", user.id);
  } else {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
