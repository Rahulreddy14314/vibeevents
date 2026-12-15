"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  Edit3,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { APP_CONFIG } from "@/lib/config";
import { downloadApplicationPdf } from "@/lib/pdf-pass";
import { withdrawApplicationAction } from "@/app/actions/volunteer";
import {
  encodePassPayload,
  formatDate,
  formatTime,
  isDeadlinePassed,
} from "@/lib/utils";
import type { ApplicationWithRelations } from "@/types/database";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ApplicationDetailClient({
  application,
  signedCollegeIdUrl,
  signedGovtIdUrl,
}: {
  application: ApplicationWithRelations;
  signedCollegeIdUrl: string | null;
  signedGovtIdUrl: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const event = application.events;
  const canModify =
    application.status === "pending" &&
    Boolean(event) &&
    event?.status === "open" &&
    !isDeadlinePassed(event!.registration_deadline);

  const sortedAppDays = [...(application.application_days ?? [])].sort((a, b) =>
    (a.event_days?.day_date ?? "").localeCompare(b.event_days?.day_date ?? "")
  );

  const confirmedDays = sortedAppDays.filter((d) => d.status === "confirmed");
  const activePassDays = confirmedDays.length > 0 ? confirmedDays : sortedAppDays;

  const preferredRoleNames = (application.preferred_role_ids ?? [])
    .map((id) => event?.event_roles?.find((r) => r.id === id)?.name)
    .filter(Boolean) as string[];

  const qrValue = encodePassPayload(application.id, application.event_id);

  const handleWithdraw = () => {
    startTransition(async () => {
      const res = await withdrawApplicationAction(application.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Application withdrawn.");
      setWithdrawOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => downloadApplicationPdf(application)}
          >
            <Download className="h-3.5 w-3.5" /> PDF Summary
          </Button>

          {canModify && event && (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href={`/dashboard/events/${event.slug}/apply?edit=${application.id}`}>
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>
              </Button>

              <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
                <DialogTrigger asChild>
                  <Button type="button" size="sm" variant="destructive">
                    <Trash2 className="h-3.5 w-3.5" /> Withdraw
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Withdraw application</DialogTitle>
                  </DialogHeader>
                  <p className="pt-4 text-sm text-muted-foreground leading-relaxed">
                    Confirm withdrawal of your application for{" "}
                    <strong className="text-foreground">{event.title}</strong>. This
                    removes your entry from the review queue.
                  </p>
                  <div className="mt-6 flex justify-end gap-3">
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        Keep
                      </Button>
                    </DialogClose>
                    <Button
                      type="button"
                      variant="default"
                      disabled={isPending}
                      onClick={handleWithdraw}
                    >
                      {isPending ? "Withdrawing" : "Confirm Withdraw"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      {/* ACCEPTED: Monochrome QR Gate Pass */}
      {application.status === "accepted" && event && (
        <section className="border border-foreground bg-card p-6 sm:p-10">
          <div className="grid grid-cols-12 gap-8 items-center">
            <div className="col-span-12 md:col-span-8 space-y-6">
              <div className="flex items-center gap-3">
                <StatusBadge status="accepted" />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Gate Pass Active
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl leading-[0.95] tracking-[-0.03em]">
                {event.title}
              </h1>

              <div className="grid gap-4 sm:grid-cols-2 border-y border-border py-5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Assigned Department
                  </div>
                  <div className="mt-1 font-display text-2xl text-foreground">
                    {application.assigned_role?.name || "General Crew"}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Venue
                  </div>
                  <div className="mt-1 text-sm text-foreground">
                    {event.venue}, {event.city}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Confirmed Shifts &amp; Call Times
                </div>
                <div className="flex flex-wrap gap-3">
                  {activePassDays.map((d) => (
                    <div
                      key={d.event_day_id}
                      className="border border-border bg-background px-4 py-2.5 text-xs"
                    >
                      <div className="font-medium text-foreground">
                        {d.event_days?.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {d.event_days ? formatDate(d.event_days.day_date) : ""} / Call{" "}
                        {d.event_days ? formatTime(d.event_days.call_time) : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {application.admin_message && (
                <div className="border-l-2 border-foreground pl-4 py-1 text-xs text-foreground">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
                    Organiser Notice
                  </span>
                  {application.admin_message}
                </div>
              )}
            </div>

            <div className="col-span-12 md:col-span-4 flex flex-col items-center justify-center border border-border bg-[#F5F4F0] p-6 text-[#0B0B0B]">
              <QRCodeSVG
                value={qrValue}
                size={180}
                level="M"
                bgColor="#F5F4F0"
                fgColor="#0B0B0B"
                includeMargin={false}
              />
              <div className="mt-4 text-center border-t border-[#0B0B0B]/15 pt-3 w-full">
                <div className="font-display text-lg text-[#0B0B0B]">
                  {application.full_name}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                  {APP_CONFIG.name} / {application.id.slice(0, 8)}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Read-only Application Dossier */}
      <section className="editorial-surface p-6 sm:p-10 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex items-center gap-3">
              <StatusBadge status={application.status} />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Submitted {formatDate(application.created_at)}
              </span>
            </div>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl tracking-[-0.02em]">
              {event?.title ?? "Application Dossier"}
            </h2>
            {event && (
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {event.venue}, {event.city}
              </p>
            )}
          </div>

          {application.admin_message && application.status !== "accepted" && (
            <div className="max-w-md border-l-2 border-foreground pl-4 py-1 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
                Organiser Notice
              </span>
              {application.admin_message}
            </div>
          )}
        </div>

        {/* Shift Days */}
        <div className="space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            01 / Shift Availability
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {sortedAppDays.map((d) => (
              <div
                key={d.event_day_id}
                className="border border-border bg-background p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {d.event_days?.label ?? "Event Day"}
                  </span>
                  <span className="border border-border px-2 py-0.5 font-mono text-[10px] uppercase">
                    {d.status}
                  </span>
                </div>
                {d.event_days && (
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {formatDate(d.event_days.day_date)} / Call{" "}
                    {formatTime(d.event_days.call_time)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Fields */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="border border-border p-5 space-y-2.5 text-sm">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground pb-2 border-b border-border">
              02 / Personal &amp; Academic
            </div>
            <div>
              <span className="text-muted-foreground">Name:</span>{" "}
              {application.full_name}
            </div>
            <div>
              <span className="text-muted-foreground">Email:</span>{" "}
              {application.email}
            </div>
            <div>
              <span className="text-muted-foreground">Phone / WhatsApp:</span>{" "}
              {application.phone} / {application.whatsapp}
            </div>
            <div>
              <span className="text-muted-foreground">DOB / Gender:</span>{" "}
              {formatDate(application.dob)} / {application.gender}
            </div>
            <div>
              <span className="text-muted-foreground">City:</span> {application.city}
            </div>
            <div>
              <span className="text-muted-foreground">College:</span>{" "}
              {application.college}
            </div>
            <div>
              <span className="text-muted-foreground">Course:</span>{" "}
              {application.course} ({application.year_of_study})
            </div>
            <div>
              <span className="text-muted-foreground">Roll Number:</span>{" "}
              {application.roll_no}
            </div>
          </div>

          <div className="border border-border p-5 space-y-2.5 text-sm">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground pb-2 border-b border-border">
              03 / Preferences &amp; Emergency
            </div>
            <div>
              <span className="text-muted-foreground">Preferred Roles:</span>{" "}
              {preferredRoleNames.map((n, i) => `0${i + 1} ${n}`).join(" / ") || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">T-Shirt / Diet:</span>{" "}
              {application.tshirt_size} / {application.dietary}
            </div>
            <div>
              <span className="text-muted-foreground">Skills:</span>{" "}
              {(application.skills ?? []).join(", ")}
            </div>
            <div>
              <span className="text-muted-foreground">Emergency:</span>{" "}
              {application.emergency_name} ({application.emergency_relation}) /{" "}
              {application.emergency_phone}
            </div>
            {application.medical_notes && (
              <div>
                <span className="text-muted-foreground">Medical Notes:</span>{" "}
                {application.medical_notes}
              </div>
            )}
            <div className="pt-3 border-t border-border">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
                Statement
              </span>
              <p className="text-xs leading-relaxed text-foreground">
                {application.why_volunteer}
              </p>
            </div>
          </div>
        </div>

        {/* Documents + Signature */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div className="flex flex-wrap items-center gap-3">
            {signedCollegeIdUrl ? (
              <a
                href={signedCollegeIdUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider hover:border-foreground"
              >
                College ID <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                College ID: {application.college_id_url}
              </span>
            )}
            {signedGovtIdUrl ? (
              <a
                href={signedGovtIdUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider hover:border-foreground"
              >
                Govt ID <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Govt ID: {application.govt_id_url}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-foreground">
            <Check className="h-3.5 w-3.5" /> Signed: {application.e_signature}
          </div>
        </div>
      </section>
    </div>
  );
}
