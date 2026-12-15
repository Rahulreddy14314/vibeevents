import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { isDeadlinePassed } from "@/lib/utils";
import {
  ApplicationWizard,
  type WizardFormState,
} from "@/components/volunteer/application-wizard";
import { Button } from "@/components/ui/button";
import type { EventWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ApplyEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { slug } = await params;
  const { edit } = await searchParams;
  const { user, profile } = await getCurrentUserProfile();
  if (!user || !profile) redirect("/login");

  const supabase = await createClient();
  const { data: eventRaw } = await supabase
    .from("events")
    .select("*, event_days(*), event_roles(*)")
    .eq("slug", slug)
    .single();

  if (!eventRaw) notFound();
  const event = eventRaw as unknown as EventWithRelations;

  const deadlinePassed = isDeadlinePassed(event.registration_deadline);
  const { data: existingApp } = await supabase
    .from("applications")
    .select("*, application_days(*)")
    .eq("event_id", event.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (event.status !== "open" || deadlinePassed) {
    return (
      <div className="mx-auto max-w-xl editorial-surface p-10 text-center space-y-5">
        <AlertTriangle className="mx-auto h-6 w-6 text-foreground" />
        <h1 className="font-display text-3xl">Applications closed</h1>
        <p className="text-sm text-muted-foreground">
          The registration window for {event.title} has closed.
        </p>
        <Button asChild variant="outline">
          <Link href={`/dashboard/events/${event.slug}`}>Back to Event</Link>
        </Button>
      </div>
    );
  }

  // Block duplicate applications unless explicitly editing own pending application
  if (existingApp && (!edit || existingApp.id !== edit || existingApp.status !== "pending")) {
    redirect(`/dashboard/applications/${existingApp.id}`);
  }

  let initialDraft: Partial<WizardFormState> | undefined;
  if (existingApp && edit === existingApp.id) {
    const appDays = (existingApp.application_days ?? []) as Array<{
      event_day_id: string;
    }>;
    initialDraft = {
      full_name: existingApp.full_name,
      email: existingApp.email,
      phone: existingApp.phone,
      whatsapp: existingApp.whatsapp,
      dob: existingApp.dob,
      gender: existingApp.gender,
      city: existingApp.city,
      college: existingApp.college,
      course: existingApp.course,
      year_of_study: existingApp.year_of_study,
      roll_no: existingApp.roll_no,
      college_id_url: existingApp.college_id_url,
      college_id_name: "Saved College ID",
      selected_day_ids: appDays.map((d) => d.event_day_id),
      preferred_role_ids: existingApp.preferred_role_ids ?? [],
      tshirt_size: existingApp.tshirt_size,
      dietary: existingApp.dietary,
      prior_experience: existingApp.prior_experience ?? "",
      skills: existingApp.skills ?? [],
      why_volunteer: existingApp.why_volunteer,
      medical_notes: existingApp.medical_notes ?? "",
      emergency_name: existingApp.emergency_name,
      emergency_phone: existingApp.emergency_phone,
      emergency_relation: existingApp.emergency_relation,
      govt_id_url: existingApp.govt_id_url,
      govt_id_name: "Saved Govt ID",
      terms_accepted: existingApp.terms_accepted,
      acknowledgement_accepted: existingApp.acknowledgement_accepted,
      e_signature: existingApp.e_signature,
    };
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/dashboard/events/${event.slug}`}
        className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {event.title}
      </Link>
      <ApplicationWizard
        event={event}
        profile={profile}
        initialDraft={initialDraft}
        editApplicationId={existingApp && edit === existingApp.id ? existingApp.id : undefined}
      />
    </div>
  );
}
