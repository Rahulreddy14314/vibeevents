import { notFound, redirect } from "next/navigation";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { ApplicationDetailClient } from "@/components/volunteer/application-detail-client";
import type { ApplicationWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await getCurrentUserProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: appRaw } = await supabase
    .from("applications")
    .select(
      "*, events(*, event_days(*), event_roles(*)), assigned_role:event_roles(*), application_days(*, event_days(*)), attendance(*)"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!appRaw) notFound();

  const application = appRaw as unknown as ApplicationWithRelations;

  let signedCollegeIdUrl: string | null = null;
  let signedGovtIdUrl: string | null = null;

  if (application.college_id_url && !application.college_id_url.startsWith("seed/")) {
    const { data } = await supabase.storage
      .from("ids")
      .createSignedUrl(application.college_id_url, 60 * 30);
    signedCollegeIdUrl = data?.signedUrl ?? null;
  }
  if (application.govt_id_url && !application.govt_id_url.startsWith("seed/")) {
    const { data } = await supabase.storage
      .from("ids")
      .createSignedUrl(application.govt_id_url, 60 * 30);
    signedGovtIdUrl = data?.signedUrl ?? null;
  }

  return (
    <ApplicationDetailClient
      application={application}
      signedCollegeIdUrl={signedCollegeIdUrl}
      signedGovtIdUrl={signedGovtIdUrl}
    />
  );
}
