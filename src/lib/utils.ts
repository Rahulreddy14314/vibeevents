import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string | Date, opts?: Intl.DateTimeFormatOptions) {
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...opts,
  }).format(date);
}

export function formatTime(timeStr: string) {
  if (!timeStr) return "";
  const [hoursStr, minutesStr] = timeStr.split(":");
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr ?? "0");
  if (Number.isNaN(hours)) return timeStr;
  const suffix = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${minutes.toString().padStart(2, "0")} ${suffix}`;
}

export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/\u0000/g, "")
    .trim();
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function isDeadlinePassed(deadline: string): boolean {
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return true;
  return d.getTime() < Date.now();
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr).getTime();
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function encodePassPayload(applicationId: string, eventId: string): string {
  return JSON.stringify({
    v: 1,
    app: applicationId,
    evt: eventId,
  });
}

export function decodePassPayload(raw: string): { app: string; evt?: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed) as { app?: string; evt?: string };
    if (parsed && typeof parsed.app === "string" && /^[0-9a-f-]{36}$/i.test(parsed.app)) {
      return { app: parsed.app, evt: parsed.evt };
    }
  } catch {
    // Allow direct UUID scan fallback
    if (/^[0-9a-f-]{36}$/i.test(trimmed)) {
      return { app: trimmed };
    }
  }
  return null;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "CP";
}
