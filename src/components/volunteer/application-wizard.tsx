"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import {
  APP_CONFIG,
  DIETARY_OPTIONS,
  GENDER_OPTIONS,
  TSHIRT_SIZES,
  VOLUNTEER_SKILLS,
  YEAR_OF_STUDY_OPTIONS,
} from "@/lib/config";
import {
  step1PersonalSchema,
  step2CollegeSchema,
  step3PreferencesSchema,
  step4ExperienceSchema,
  step5TermsSchema,
} from "@/lib/validations";
import { submitApplicationAction } from "@/app/actions/volunteer";
import { formatDate, formatTime } from "@/lib/utils";
import type { EventWithRelations, Profile } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/radix-controls";

export interface WizardFormState {
  full_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  dob: string;
  gender: string;
  city: string;
  college: string;
  course: string;
  year_of_study: string;
  roll_no: string;
  college_id_url: string;
  college_id_preview?: string;
  college_id_name?: string;
  selected_day_ids: string[];
  preferred_role_ids: string[];
  tshirt_size: string;
  dietary: string;
  prior_experience: string;
  skills: string[];
  why_volunteer: string;
  medical_notes: string;
  emergency_name: string;
  emergency_phone: string;
  emergency_relation: string;
  govt_id_url: string;
  govt_id_preview?: string;
  govt_id_name?: string;
  terms_accepted: boolean;
  acknowledgement_accepted: boolean;
  e_signature: string;
}

const STEP_META = [
  { num: "01", title: "Personal details" },
  { num: "02", title: "Academic credentials" },
  { num: "03", title: "Shifts & department" },
  { num: "04", title: "Experience & emergency" },
  { num: "05", title: "Terms & e-signature" },
  { num: "06", title: "Review & submit" },
];

function IdDropzone({
  label,
  kind,
  valuePath,
  previewUrl,
  fileName,
  error,
  onUploaded,
}: {
  label: string;
  kind: "college" | "govt";
  valuePath: string;
  previewUrl?: string;
  fileName?: string;
  error?: string;
  onUploaded: (data: { path: string; signedUrl: string | null; name: string }) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    if (file.size > APP_CONFIG.maxUploadBytes) {
      toast.error("File exceeds 5MB limit.");
      return;
    }
    const allowed = APP_CONFIG.allowedIdMimeTypes as readonly string[];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPG, PNG, or PDF files are accepted.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/upload-id", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload failed");
        return;
      }
      onUploaded({
        path: json.path,
        signedUrl: json.signedUrl,
        name: file.name,
      });
      toast.success(`${label} uploaded.`);
    } catch {
      toast.error("Upload failed. Please retry.");
    } finally {
      setUploading(false);
    }
  };

  const isPdf = (fileName || valuePath).toLowerCase().endsWith(".pdf");

  return (
    <div className="space-y-2">
      <Label>{label} — JPG / PNG / PDF, max 5MB</Label>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        className={`flex flex-col items-center justify-center rounded-[2px] border border-dashed p-6 text-center transition-colors cursor-pointer ${
          dragging
            ? "border-foreground bg-muted"
            : error
              ? "border-foreground"
              : "border-border bg-card hover:border-foreground/50"
        }`}
      >
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />
        {uploading ? (
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Uploading document
          </div>
        ) : valuePath ? (
          <div className="flex flex-col items-center gap-2.5">
            {previewUrl && !isPdf ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={`${label} preview`}
                className="h-24 w-auto border border-border object-cover grayscale"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center border border-foreground">
                <FileText className="h-4 w-4" />
              </div>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <Check className="h-3.5 w-3.5" />
              {fileName || "Uploaded"} — Replace
            </span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <UploadCloud className="mx-auto h-5 w-5 text-muted-foreground" />
            <div className="text-xs text-foreground">
              Drop file here or select from device
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Private encrypted storage
            </div>
          </div>
        )}
      </label>
      {error && (
        <p className="font-mono text-[11px] text-foreground underline">{error}</p>
      )}
    </div>
  );
}

export function ApplicationWizard({
  event,
  profile,
  initialDraft,
  editApplicationId,
}: {
  event: EventWithRelations;
  profile: Profile;
  initialDraft?: Partial<WizardFormState>;
  editApplicationId?: string;
}) {
  const router = useRouter();
  const storageKey = `vibeevents-draft-${event.id}`;
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<WizardFormState>({
    full_name: initialDraft?.full_name ?? profile.full_name ?? "",
    email: initialDraft?.email ?? profile.email ?? "",
    phone: initialDraft?.phone ?? profile.phone ?? "",
    whatsapp: initialDraft?.whatsapp ?? profile.phone ?? "",
    dob: initialDraft?.dob ?? "",
    gender: initialDraft?.gender ?? "Prefer not to say",
    city: initialDraft?.city ?? "Hyderabad",
    college: initialDraft?.college ?? "",
    course: initialDraft?.course ?? "",
    year_of_study: initialDraft?.year_of_study ?? "2nd Year",
    roll_no: initialDraft?.roll_no ?? "",
    college_id_url: initialDraft?.college_id_url ?? "",
    college_id_preview: initialDraft?.college_id_preview ?? "",
    college_id_name: initialDraft?.college_id_name ?? "",
    selected_day_ids: initialDraft?.selected_day_ids ?? [],
    preferred_role_ids: initialDraft?.preferred_role_ids ?? [],
    tshirt_size: initialDraft?.tshirt_size ?? "M",
    dietary: initialDraft?.dietary ?? "None",
    prior_experience: initialDraft?.prior_experience ?? "",
    skills: initialDraft?.skills ?? [],
    why_volunteer: initialDraft?.why_volunteer ?? "",
    medical_notes: initialDraft?.medical_notes ?? "",
    emergency_name: initialDraft?.emergency_name ?? "",
    emergency_phone: initialDraft?.emergency_phone ?? "",
    emergency_relation: initialDraft?.emergency_relation ?? "Parent",
    govt_id_url: initialDraft?.govt_id_url ?? "",
    govt_id_preview: initialDraft?.govt_id_preview ?? "",
    govt_id_name: initialDraft?.govt_id_name ?? "",
    terms_accepted: initialDraft?.terms_accepted ?? false,
    acknowledgement_accepted: initialDraft?.acknowledgement_accepted ?? false,
    e_signature: initialDraft?.e_signature ?? "",
  });

  useEffect(() => {
    if (editApplicationId) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WizardFormState>;
        setForm((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore invalid draft
    }
  }, [editApplicationId, storageKey]);

  useEffect(() => {
    if (editApplicationId) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(form));
    } catch {
      // Ignore storage quota errors
    }
  }, [form, editApplicationId, storageKey]);

  const updateField = <K extends keyof WizardFormState>(
    key: K,
    value: WizardFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const validateCurrentStep = (): boolean => {
    let result;
    if (step === 0) result = step1PersonalSchema.safeParse(form);
    else if (step === 1) result = step2CollegeSchema.safeParse(form);
    else if (step === 2) result = step3PreferencesSchema.safeParse(form);
    else if (step === 3) result = step4ExperienceSchema.safeParse(form);
    else if (step === 4) result = step5TermsSchema.safeParse(form);
    else return true;

    if (result.success) {
      setErrors({});
      return true;
    }

    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    setErrors(fieldErrors);
    toast.error(result.error.issues[0]?.message ?? "Check required fields");
    return false;
  };

  const nextStep = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(STEP_META.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const prevStep = () => {
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const res = await submitApplicationAction(
      {
        ...form,
        event_id: event.id,
      },
      editApplicationId
    );
    setSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      if ("existingApplicationId" in res && res.existingApplicationId) {
        router.push(`/dashboard/applications/${res.existingApplicationId}`);
      }
      return;
    }

    if (!editApplicationId) {
      window.localStorage.removeItem(storageKey);
    }

    toast.success(
      editApplicationId ? "Application updated." : "Application submitted."
    );
    router.push(`/dashboard/applications/${res.applicationId}`);
    router.refresh();
  };

  const progressPct = ((step + 1) / STEP_META.length) * 100;
  const sortedDays = [...(event.event_days ?? [])].sort((a, b) =>
    a.day_date.localeCompare(b.day_date)
  );

  const toggleDay = (dayId: string) => {
    const exists = form.selected_day_ids.includes(dayId);
    updateField(
      "selected_day_ids",
      exists
        ? form.selected_day_ids.filter((id) => id !== dayId)
        : [...form.selected_day_ids, dayId]
    );
  };

  const toggleRole = (roleId: string) => {
    const exists = form.preferred_role_ids.includes(roleId);
    if (exists) {
      updateField(
        "preferred_role_ids",
        form.preferred_role_ids.filter((id) => id !== roleId)
      );
      return;
    }
    if (form.preferred_role_ids.length >= 3) {
      toast.info("Maximum 3 preferred roles.");
      return;
    }
    updateField("preferred_role_ids", [...form.preferred_role_ids, roleId]);
  };

  const toggleSkill = (skill: string) => {
    const exists = form.skills.includes(skill);
    if (exists) {
      updateField(
        "skills",
        form.skills.filter((s) => s !== skill)
      );
      return;
    }
    if (form.skills.length >= 8) {
      toast.info("Maximum 8 skills.");
      return;
    }
    updateField("skills", [...form.skills, skill]);
  };

  const currentMeta = STEP_META[step]!;

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-20">
      {/* Thin 1px Progress Line */}
      <div className="space-y-4">
        <div className="h-[2px] w-full bg-border overflow-hidden">
          <div
            className="h-full bg-foreground transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-baseline gap-5">
            <span className="font-display text-6xl sm:text-8xl leading-none tracking-[-0.04em] text-muted-foreground">
              {currentMeta.num}
            </span>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {editApplicationId ? "Edit Pending Application" : event.title}
              </div>
              <h1 className="mt-1 font-display text-3xl sm:text-5xl tracking-[-0.02em]">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Step {step + 1} of {STEP_META.length}
          </div>
        </div>
      </div>

      {/* Step Content Panel */}
      <div className="editorial-surface p-6 sm:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-7"
          >
            {step === 0 && (
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="full_name">Full Legal Name</Label>
                  <Input
                    id="full_name"
                    variant="underline"
                    value={form.full_name}
                    onChange={(e) => updateField("full_name", e.target.value)}
                    placeholder="Ananya Rao"
                  />
                  {errors.full_name && (
                    <p className="font-mono text-[11px] underline">{errors.full_name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    variant="underline"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+91 90001 20001"
                  />
                  {errors.phone && (
                    <p className="font-mono text-[11px] underline">{errors.phone}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="whatsapp">WhatsApp Number</Label>
                  <Input
                    id="whatsapp"
                    variant="underline"
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) => updateField("whatsapp", e.target.value)}
                    placeholder="+91 90001 20001"
                  />
                  {errors.whatsapp && (
                    <p className="font-mono text-[11px] underline">{errors.whatsapp}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <Input
                    id="dob"
                    variant="underline"
                    type="date"
                    value={form.dob}
                    onChange={(e) => updateField("dob", e.target.value)}
                  />
                  {errors.dob && (
                    <p className="font-mono text-[11px] underline">{errors.dob}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <select
                    id="gender"
                    value={form.gender}
                    onChange={(e) => updateField("gender", e.target.value)}
                    className="flex h-11 w-full rounded-none border-0 border-b border-border bg-background px-0 text-sm text-foreground focus-visible:outline-none focus-visible:border-foreground"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g} className="bg-background text-foreground">
                        {g}
                      </option>
                    ))}
                  </select>
                  {errors.gender && (
                    <p className="font-mono text-[11px] underline">{errors.gender}</p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="city">Current City</Label>
                  <Input
                    id="city"
                    variant="underline"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Hyderabad"
                  />
                  {errors.city && (
                    <p className="font-mono text-[11px] underline">{errors.city}</p>
                  )}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="college">College / University</Label>
                  <Input
                    id="college"
                    variant="underline"
                    value={form.college}
                    onChange={(e) => updateField("college", e.target.value)}
                    placeholder="IIIT Hyderabad"
                  />
                  {errors.college && (
                    <p className="font-mono text-[11px] underline">{errors.college}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="course">Course / Major</Label>
                  <Input
                    id="course"
                    variant="underline"
                    value={form.course}
                    onChange={(e) => updateField("course", e.target.value)}
                    placeholder="B.Tech CSE"
                  />
                  {errors.course && (
                    <p className="font-mono text-[11px] underline">{errors.course}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="year_of_study">Year of Study</Label>
                  <select
                    id="year_of_study"
                    value={form.year_of_study}
                    onChange={(e) => updateField("year_of_study", e.target.value)}
                    className="flex h-11 w-full rounded-none border-0 border-b border-border bg-background px-0 text-sm text-foreground focus-visible:outline-none focus-visible:border-foreground"
                  >
                    {YEAR_OF_STUDY_OPTIONS.map((y) => (
                      <option key={y} value={y} className="bg-background text-foreground">
                        {y}
                      </option>
                    ))}
                  </select>
                  {errors.year_of_study && (
                    <p className="font-mono text-[11px] underline">{errors.year_of_study}</p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="roll_no">Roll / Student ID Number</Label>
                  <Input
                    id="roll_no"
                    variant="underline"
                    value={form.roll_no}
                    onChange={(e) => updateField("roll_no", e.target.value)}
                    placeholder="2023101042"
                  />
                  {errors.roll_no && (
                    <p className="font-mono text-[11px] underline">{errors.roll_no}</p>
                  )}
                </div>

                <div className="sm:col-span-2 pt-2">
                  <IdDropzone
                    label="College ID Card"
                    kind="college"
                    valuePath={form.college_id_url}
                    previewUrl={form.college_id_preview}
                    fileName={form.college_id_name}
                    error={errors.college_id_url}
                    onUploaded={({ path, signedUrl, name }) => {
                      updateField("college_id_url", path);
                      updateField("college_id_preview", signedUrl ?? "");
                      updateField("college_id_name", name);
                    }}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-8">
                <div className="space-y-3">
                  <Label>Select Available Dates</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {sortedDays.map((day) => {
                      const active = form.selected_day_ids.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => toggleDay(day.id)}
                          className={`flex items-start justify-between rounded-[2px] border p-4 text-left transition-colors cursor-pointer ${
                            active
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-transparent text-foreground hover:border-foreground/50"
                          }`}
                        >
                          <div>
                            <div className="text-sm font-medium">{day.label}</div>
                            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider opacity-75">
                              {formatDate(day.day_date)} / Call {formatTime(day.call_time)}
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {errors.selected_day_ids && (
                    <p className="font-mono text-[11px] underline">{errors.selected_day_ids}</p>
                  )}
                </div>

                <div className="space-y-3">
                  <Label>Rank up to 3 Preferred Roles (click in priority order)</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(event.event_roles ?? []).map((role) => {
                      const rankIdx = form.preferred_role_ids.indexOf(role.id);
                      const active = rankIdx !== -1;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => toggleRole(role.id)}
                          className={`rounded-[2px] border p-4 text-left transition-colors cursor-pointer ${
                            active
                              ? "border-foreground bg-muted"
                              : "border-border bg-transparent hover:border-foreground/50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{role.name}</span>
                            {active && (
                              <span className="border border-foreground bg-foreground px-2 py-0.5 font-mono text-[10px] text-background">
                                0{rankIdx + 1}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            {role.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  {errors.preferred_role_ids && (
                    <p className="font-mono text-[11px] underline">
                      {errors.preferred_role_ids}
                    </p>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 pt-2">
                  <div className="space-y-2.5">
                    <Label>Crew T-Shirt Size</Label>
                    <div className="flex flex-wrap gap-2">
                      {TSHIRT_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateField("tshirt_size", sz)}
                          className={`rounded-[2px] border px-3.5 py-2 font-mono text-xs cursor-pointer ${
                            form.tshirt_size === sz
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-transparent text-foreground"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dietary">Dietary Preference</Label>
                    <select
                      id="dietary"
                      value={form.dietary}
                      onChange={(e) => updateField("dietary", e.target.value)}
                      className="flex h-11 w-full rounded-none border-0 border-b border-border bg-background px-0 text-sm text-foreground focus-visible:outline-none focus-visible:border-foreground"
                    >
                      {DIETARY_OPTIONS.map((d) => (
                        <option key={d} value={d} className="bg-background text-foreground">
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <Label>Relevant Skills (select at least one)</Label>
                  <div className="flex flex-wrap gap-2">
                    {VOLUNTEER_SKILLS.map((sk) => {
                      const active = form.skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleSkill(sk)}
                          className={`rounded-[2px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                            active
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-transparent text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {sk}
                        </button>
                      );
                    })}
                  </div>
                  {errors.skills && (
                    <p className="font-mono text-[11px] underline">{errors.skills}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prior_experience">
                    Prior Event Experience (Optional)
                  </Label>
                  <Textarea
                    id="prior_experience"
                    variant="underline"
                    value={form.prior_experience}
                    onChange={(e) => updateField("prior_experience", e.target.value)}
                    placeholder="Stage management, campus festivals, hospitality..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="why_volunteer">
                    Statement of Interest for {event.title}
                  </Label>
                  <Textarea
                    id="why_volunteer"
                    variant="underline"
                    value={form.why_volunteer}
                    onChange={(e) => updateField("why_volunteer", e.target.value)}
                    placeholder="Briefly describe your motivation and reliability..."
                  />
                  {errors.why_volunteer && (
                    <p className="font-mono text-[11px] underline">{errors.why_volunteer}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="medical_notes">
                    Medical / Allergy Notes (Optional)
                  </Label>
                  <Input
                    id="medical_notes"
                    variant="underline"
                    value={form.medical_notes}
                    onChange={(e) => updateField("medical_notes", e.target.value)}
                    placeholder="Any allergies or medical requirements"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-3 pt-4 border-t border-border">
                  <div className="space-y-2">
                    <Label htmlFor="emergency_name">Emergency Contact</Label>
                    <Input
                      id="emergency_name"
                      variant="underline"
                      value={form.emergency_name}
                      onChange={(e) => updateField("emergency_name", e.target.value)}
                    />
                    {errors.emergency_name && (
                      <p className="font-mono text-[11px] underline">{errors.emergency_name}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency_phone">Emergency Phone</Label>
                    <Input
                      id="emergency_phone"
                      variant="underline"
                      type="tel"
                      value={form.emergency_phone}
                      onChange={(e) => updateField("emergency_phone", e.target.value)}
                    />
                    {errors.emergency_phone && (
                      <p className="font-mono text-[11px] underline">{errors.emergency_phone}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emergency_relation">Relationship</Label>
                    <Input
                      id="emergency_relation"
                      variant="underline"
                      value={form.emergency_relation}
                      onChange={(e) => updateField("emergency_relation", e.target.value)}
                      placeholder="Parent / Guardian"
                    />
                    {errors.emergency_relation && (
                      <p className="font-mono text-[11px] underline">{errors.emergency_relation}</p>
                    )}
                  </div>
                </div>

                <IdDropzone
                  label="Government Photo ID"
                  kind="govt"
                  valuePath={form.govt_id_url}
                  previewUrl={form.govt_id_preview}
                  fileName={form.govt_id_name}
                  error={errors.govt_id_url}
                  onUploaded={({ path, signedUrl, name }) => {
                    updateField("govt_id_url", path);
                    updateField("govt_id_preview", signedUrl ?? "");
                    updateField("govt_id_name", name);
                  }}
                />
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Code of Conduct &amp; Terms</Label>
                  <div className="max-h-52 overflow-y-auto border border-border bg-background p-5 text-xs leading-relaxed text-muted-foreground space-y-3">
                    <p>
                      <strong className="text-foreground">01 / Punctuality:</strong> Accepted
                      volunteers report 15 minutes prior to the published call time.
                    </p>
                    <p>
                      <strong className="text-foreground">02 / Confidentiality:</strong>{" "}
                      Green rooms and production areas are non-recording zones unless cleared
                      by production leads.
                    </p>
                    <p>
                      <strong className="text-foreground">03 / Conduct:</strong> Crew members
                      maintain sobriety and professional conduct throughout assigned shifts.
                    </p>
                    <p>
                      <strong className="text-foreground">04 / Selection:</strong> Application
                      submission does not guarantee placement. Final roles and shift dates are
                      assigned at the organiser&apos;s discretion.
                    </p>
                    <p>
                      <strong className="text-foreground">05 / Identification:</strong>{" "}
                      Uploaded documents are used solely for arena credentialing.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="flex items-start gap-3 border border-border p-4 cursor-pointer">
                    <Checkbox
                      checked={form.terms_accepted}
                      onCheckedChange={(v) =>
                        updateField("terms_accepted", Boolean(v))
                      }
                    />
                    <span className="text-xs leading-relaxed text-foreground">
                      I accept the Volunteer Terms &amp; Conditions for {event.title}.
                    </span>
                  </label>
                  {errors.terms_accepted && (
                    <p className="font-mono text-[11px] underline">{errors.terms_accepted}</p>
                  )}

                  <label className="flex items-start gap-3 border border-border p-4 cursor-pointer">
                    <Checkbox
                      checked={form.acknowledgement_accepted}
                      onCheckedChange={(v) =>
                        updateField("acknowledgement_accepted", Boolean(v))
                      }
                    />
                    <span className="text-xs leading-relaxed text-foreground">
                      I acknowledge the requirements regarding conduct, punctuality, and
                      organiser selection discretion.
                    </span>
                  </label>
                  {errors.acknowledgement_accepted && (
                    <p className="font-mono text-[11px] underline">
                      {errors.acknowledgement_accepted}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="e_signature">
                    E-Signature — Type exact full name ({form.full_name || "Full Name"})
                  </Label>
                  <Input
                    id="e_signature"
                    variant="underline"
                    value={form.e_signature}
                    onChange={(e) => updateField("e_signature", e.target.value)}
                    placeholder={form.full_name || "Full Legal Name"}
                    className="font-display text-2xl h-12"
                  />
                  {errors.e_signature && (
                    <p className="font-mono text-[11px] underline">{errors.e_signature}</p>
                  )}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-6">
                <div className="grid gap-6 sm:grid-cols-2 text-xs">
                  <div className="border border-border p-5 space-y-2">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      01 / Personal &amp; Academic
                    </div>
                    <div className="text-sm font-medium">{form.full_name}</div>
                    <div className="text-muted-foreground">
                      {form.phone} / WhatsApp {form.whatsapp}
                    </div>
                    <div className="text-muted-foreground">
                      {form.college} — {form.course} ({form.year_of_study})
                    </div>
                    <div className="text-muted-foreground">Roll: {form.roll_no}</div>
                  </div>

                  <div className="border border-border p-5 space-y-2">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      02 / Shifts &amp; Preferences
                    </div>
                    <div>
                      Days:{" "}
                      {form.selected_day_ids
                        .map((id) => sortedDays.find((d) => d.id === id)?.label)
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                    <div>
                      Roles:{" "}
                      {form.preferred_role_ids
                        .map(
                          (id, i) =>
                            `0${i + 1} ${event.event_roles.find((r) => r.id === id)?.name}`
                        )
                        .join(" / ")}
                    </div>
                    <div className="text-muted-foreground">
                      Tee {form.tshirt_size} / Diet {form.dietary}
                    </div>
                  </div>

                  <div className="border border-border p-5 space-y-2 sm:col-span-2">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      03 / Experience &amp; Signature
                    </div>
                    <div>Skills: {form.skills.join(", ")}</div>
                    <div className="text-muted-foreground">
                      Statement: {form.why_volunteer}
                    </div>
                    <div className="text-muted-foreground">
                      Emergency: {form.emergency_name} ({form.emergency_relation}) /{" "}
                      {form.emergency_phone}
                    </div>
                    <div className="pt-1 font-mono text-[11px] uppercase tracking-wider">
                      IDs Attached / Signed: {form.e_signature}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Bar */}
        <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={step === 0 || submitting}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Previous
          </Button>

          {step < STEP_META.length - 1 ? (
            <Button type="button" onClick={nextStep}>
              Continue <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Submitting
                </>
              ) : editApplicationId ? (
                "Save Changes"
              ) : (
                "Submit Application"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
