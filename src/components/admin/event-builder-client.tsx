"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Edit3,
  Loader2,
  Plus,
  QrCode,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import {
  updateEventStatusAction,
  upsertEventAction,
} from "@/app/actions/admin";
import { generatePosterSvgDataUrl } from "@/lib/posters";
import { formatDate, slugify } from "@/lib/utils";
import type { EventStatus, EventType, EventWithRelations } from "@/types/database";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DayDraft {
  id?: string;
  day_date: string;
  label: string;
  start_time: string;
  end_time: string;
  call_time: string;
}

interface RoleDraft {
  id?: string;
  name: string;
  description: string;
  slots_total: number;
}

interface EventDraft {
  id?: string;
  title: string;
  slug: string;
  type: EventType;
  tagline: string;
  description: string;
  venue: string;
  city: string;
  venue_map_url: string;
  perksText: string;
  poster_url: string;
  banner_url: string;
  accent_color: string;
  registration_deadline: string;
  status: EventStatus;
  days: DayDraft[];
  roles: RoleDraft[];
}

function emptyDraft(): EventDraft {
  const nextMonth = new Date(Date.now() + 25 * 86400_000)
    .toISOString()
    .slice(0, 10);
  const deadline = new Date(Date.now() + 20 * 86400_000)
    .toISOString()
    .slice(0, 16);

  return {
    title: "",
    slug: "",
    type: "concert",
    tagline: "",
    description: "",
    venue: "",
    city: "Hyderabad",
    venue_map_url: "",
    perksText: "Official Crew Tee, Meals & Hydration, Verified Certificate",
    poster_url: "",
    banner_url: "",
    accent_color: "#0B0B0B",
    registration_deadline: deadline,
    status: "open",
    days: [
      {
        day_date: nextMonth,
        label: "Day 1 — Main Show",
        start_time: "16:00",
        end_time: "23:00",
        call_time: "13:30",
      },
    ],
    roles: [
      {
        name: "Registration Desk",
        description: "Gate check-in, wristbands, and attendee triage.",
        slots_total: 12,
      },
      {
        name: "Crowd Management",
        description: "Queue flow, barricade safety, and stage transitions.",
        slots_total: 18,
      },
    ],
  };
}

function eventToDraft(ev: EventWithRelations): EventDraft {
  return {
    id: ev.id,
    title: ev.title,
    slug: ev.slug,
    type: ev.type,
    tagline: ev.tagline,
    description: ev.description,
    venue: ev.venue,
    city: ev.city,
    venue_map_url: ev.venue_map_url ?? "",
    perksText: (ev.perks ?? []).join(", "),
    poster_url: ev.poster_url ?? "",
    banner_url: ev.banner_url ?? "",
    accent_color: ev.accent_color || "#0B0B0B",
    registration_deadline: ev.registration_deadline.slice(0, 16),
    status: ev.status,
    days: (ev.event_days ?? []).map((d) => ({
      id: d.id,
      day_date: d.day_date,
      label: d.label,
      start_time: d.start_time.slice(0, 5),
      end_time: d.end_time.slice(0, 5),
      call_time: d.call_time.slice(0, 5),
    })),
    roles: (ev.event_roles ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      slots_total: r.slots_total,
    })),
  };
}

export function EventBuilderClient({
  initialEvents,
}: {
  initialEvents: EventWithRelations[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<EventDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const openCreate = () => {
    setDraft(emptyDraft());
    setModalOpen(true);
  };

  const openEdit = (ev: EventWithRelations) => {
    setDraft(eventToDraft(ev));
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File, kind: "poster" | "banner") => {
    setUploadingKind(kind);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/upload-poster", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload failed");
        return;
      }
      setDraft((prev) => ({
        ...prev,
        [kind === "poster" ? "poster_url" : "banner_url"]: json.publicUrl,
      }));
      toast.success(`${kind} uploaded.`);
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const perks = draft.perksText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await upsertEventAction({
      ...draft,
      perks,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(draft.id ? "Event updated." : "Event published.");
    setModalOpen(false);
    router.refresh();
  };

  const changeStatus = (id: string, status: EventStatus) => {
    startTransition(async () => {
      const res = await updateEventStatusAction(id, status);
      if (res.error) toast.error(res.error);
      else {
        toast.success(`Status updated to ${status}.`);
        router.refresh();
      }
    });
  };

  const previewPoster =
    draft.poster_url ||
    generatePosterSvgDataUrl({
      title: draft.title || "New Production",
      type: draft.type,
      city: draft.city || "Hyderabad",
      venue: draft.venue || "Venue",
    });

  return (
    <div className="space-y-8 pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            02 / Productions
          </span>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-[-0.03em]">
            Events &amp; Crew Roles
          </h1>
        </div>

        <Button type="button" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" /> Create Event
        </Button>
      </div>

      {initialEvents.length === 0 ? (
        <div className="editorial-surface p-14 text-center space-y-5">
          <p className="font-display text-3xl sm:text-4xl text-foreground">
            Create your first event
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Add event dates, upload a poster, and define crew departments.
          </p>
          <Button type="button" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Create Event
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {initialEvents.map((ev) => {
            const posterSrc =
              ev.poster_url ||
              generatePosterSvgDataUrl({
                title: ev.title,
                type: ev.type,
                city: ev.city,
                venue: ev.venue,
              });
            const totalSlots = (ev.event_roles ?? []).reduce(
              (s, r) => s + r.slots_total,
              0
            );

            return (
              <div
                key={ev.id}
                className="group editorial-surface p-5 flex flex-col sm:flex-row gap-5"
              >
                <div className="relative h-44 w-full sm:w-32 shrink-0 overflow-hidden border border-border">
                  <Image
                    src={posterSrc}
                    alt={ev.title}
                    fill
                    sizes="140px"
                    className="object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                    unoptimized
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={ev.status} />
                      <select
                        aria-label={`Change status for ${ev.title}`}
                        value={ev.status}
                        onChange={(e) =>
                          changeStatus(ev.id, e.target.value as EventStatus)
                        }
                        className="rounded-[2px] border border-border bg-background px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground"
                      >
                        <option value="draft">draft</option>
                        <option value="open">open</option>
                        <option value="closed">closed</option>
                        <option value="completed">completed</option>
                      </select>
                    </div>
                    <h2 className="mt-2 font-display text-2xl tracking-[-0.02em]">
                      {ev.title}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {ev.tagline}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      <span>{ev.event_days.length} Days</span>
                      <span>{ev.event_roles.length} Roles</span>
                      <span>{totalSlots} Slots</span>
                      <span>Closes {formatDate(ev.registration_deadline)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(ev)}
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/admin/events/${ev.id}/checkin`}>
                        <QrCode className="h-3 w-3" /> Check-In
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Editor Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>
              {draft.id ? `Edit ${draft.title}` : "Create event"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="grid gap-8 lg:grid-cols-12 pt-5">
            <div className="lg:col-span-8 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Event Title</Label>
                  <Input
                    value={draft.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setDraft((p) => ({
                        ...p,
                        title,
                        slug: p.id ? p.slug : slugify(title),
                      }));
                    }}
                    placeholder="Sunidhi Chauhan Live"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>URL Slug</Label>
                  <Input
                    value={draft.slug}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, slug: slugify(e.target.value) }))
                    }
                    placeholder="sunidhi-chauhan-live"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Event Type</Label>
                  <select
                    value={draft.type}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, type: e.target.value as EventType }))
                    }
                    className="flex h-10 w-full rounded-[2px] border border-border bg-card px-3 text-sm"
                  >
                    <option value="concert">Concert</option>
                    <option value="comic_con">Comic Con</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        status: e.target.value as EventStatus,
                      }))
                    }
                    className="flex h-10 w-full rounded-[2px] border border-border bg-card px-3 text-sm"
                  >
                    <option value="draft">Draft</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Tagline</Label>
                  <Input
                    value={draft.tagline}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, tagline: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, description: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Venue</Label>
                  <Input
                    value={draft.venue}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, venue: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Input
                    value={draft.city}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, city: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Venue Map URL (Optional)</Label>
                  <Input
                    value={draft.venue_map_url}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, venue_map_url: e.target.value }))
                    }
                    placeholder="https://maps.google.com/..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Registration Deadline</Label>
                  <Input
                    type="datetime-local"
                    value={draft.registration_deadline}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        registration_deadline: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Perks (comma-separated)</Label>
                  <Input
                    value={draft.perksText}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, perksText: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Poster Upload (optional)</Label>
                  <label className="flex h-10 items-center justify-center gap-2 rounded-[2px] border border-dashed border-border bg-card px-3 font-mono text-[10px] uppercase tracking-wider cursor-pointer hover:border-foreground">
                    <UploadCloud className="h-3.5 w-3.5" />
                    {uploadingKind === "poster" ? "Uploading" : "Upload Poster"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(f, "poster");
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <Label>Banner Upload (optional)</Label>
                  <label className="flex h-10 items-center justify-center gap-2 rounded-[2px] border border-dashed border-border bg-card px-3 font-mono text-[10px] uppercase tracking-wider cursor-pointer hover:border-foreground">
                    <UploadCloud className="h-3.5 w-3.5" />
                    {uploadingKind === "banner" ? "Uploading" : "Upload Banner"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(f, "banner");
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Day Builder */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <Label>Event Days ({draft.days.length})</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        days: [
                          ...p.days,
                          {
                            day_date: p.days[0]?.day_date || "2026-12-30",
                            label: `Day ${p.days.length + 1}`,
                            start_time: "10:00",
                            end_time: "20:00",
                            call_time: "08:30",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3 w-3" /> Add Day
                  </Button>
                </div>

                {draft.days.map((day, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 sm:grid-cols-6 items-center border border-border bg-card p-3"
                  >
                    <Input
                      className="sm:col-span-2"
                      value={day.label}
                      placeholder="Day Label"
                      onChange={(e) => {
                        const days = [...draft.days];
                        days[idx] = { ...day, label: e.target.value };
                        setDraft((p) => ({ ...p, days }));
                      }}
                    />
                    <Input
                      type="date"
                      value={day.day_date}
                      onChange={(e) => {
                        const days = [...draft.days];
                        days[idx] = { ...day, day_date: e.target.value };
                        setDraft((p) => ({ ...p, days }));
                      }}
                    />
                    <Input
                      type="time"
                      title="Call Time"
                      value={day.call_time}
                      onChange={(e) => {
                        const days = [...draft.days];
                        days[idx] = { ...day, call_time: e.target.value };
                        setDraft((p) => ({ ...p, days }));
                      }}
                    />
                    <Input
                      type="time"
                      title="Start Time"
                      value={day.start_time}
                      onChange={(e) => {
                        const days = [...draft.days];
                        days[idx] = { ...day, start_time: e.target.value };
                        setDraft((p) => ({ ...p, days }));
                      }}
                    />
                    <div className="flex items-center gap-1">
                      <Input
                        type="time"
                        title="End Time"
                        value={day.end_time}
                        onChange={(e) => {
                          const days = [...draft.days];
                          days[idx] = { ...day, end_time: e.target.value };
                          setDraft((p) => ({ ...p, days }));
                        }}
                      />
                      {draft.days.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              days: p.days.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Role Builder */}
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <Label>Departments ({draft.roles.length})</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        roles: [
                          ...p.roles,
                          {
                            name: "Hospitality",
                            description: "VIP lounge & crew support.",
                            slots_total: 10,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3 w-3" /> Add Role
                  </Button>
                </div>

                {draft.roles.map((role, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 sm:grid-cols-12 items-center border border-border bg-card p-3"
                  >
                    <Input
                      className="sm:col-span-4"
                      value={role.name}
                      placeholder="Role Name"
                      onChange={(e) => {
                        const roles = [...draft.roles];
                        roles[idx] = { ...role, name: e.target.value };
                        setDraft((p) => ({ ...p, roles }));
                      }}
                    />
                    <Input
                      className="sm:col-span-5"
                      value={role.description}
                      placeholder="Description"
                      onChange={(e) => {
                        const roles = [...draft.roles];
                        roles[idx] = { ...role, description: e.target.value };
                        setDraft((p) => ({ ...p, roles }));
                      }}
                    />
                    <Input
                      className="sm:col-span-2"
                      type="number"
                      min={1}
                      value={role.slots_total}
                      onChange={(e) => {
                        const roles = [...draft.roles];
                        roles[idx] = {
                          ...role,
                          slots_total: Number(e.target.value) || 1,
                        };
                        setDraft((p) => ({ ...p, roles }));
                      }}
                    />
                    <div className="sm:col-span-1 flex justify-end">
                      {draft.roles.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              roles: p.roles.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-4 space-y-4">
              <Label>Live Card Preview</Label>
              <div className="editorial-surface">
                <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-border">
                  <Image
                    src={previewPoster}
                    alt="Card preview"
                    fill
                    sizes="320px"
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    {draft.type.replace("_", " ")} / {draft.city || "City"}
                  </div>
                  <div className="font-display text-2xl text-foreground">
                    {draft.title || "Untitled Event"}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {draft.tagline || "Event tagline preview."}
                  </p>
                </div>
              </div>

              <Button type="submit" className="w-full h-11" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving
                  </>
                ) : draft.id ? (
                  "Save Changes"
                ) : (
                  "Publish Event"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
