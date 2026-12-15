"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Check,
  LogIn,
  LogOut,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { recordAttendanceAction } from "@/app/actions/admin";
import { decodePassPayload, formatDate, formatTime } from "@/lib/utils";
import type {
  ApplicationWithRelations,
  AttendanceRow,
  EventWithRelations,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QrCheckinClient({
  event,
  acceptedApps,
  attendanceRows,
}: {
  event: EventWithRelations;
  acceptedApps: ApplicationWithRelations[];
  attendanceRows: AttendanceRow[];
}) {
  const router = useRouter();
  const sortedDays = useMemo(
    () =>
      [...(event.event_days ?? [])].sort((a, b) =>
        a.day_date.localeCompare(b.day_date)
      ),
    [event.event_days]
  );

  const [selectedDayId, setSelectedDayId] = useState(sortedDays[0]?.id ?? "");
  const [scanMode, setScanMode] = useState<"check_in" | "check_out">("check_in");
  const [scannerActive, setScannerActive] = useState(false);
  const [search, setSearch] = useState("");
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const lastScanRef = useRef<{ text: string; ts: number }>({ text: "", ts: 0 });

  const attendanceByApp = useMemo(() => {
    const map = new Map<string, AttendanceRow>();
    for (const row of attendanceRows) {
      if (row.event_day_id === selectedDayId) {
        map.set(row.application_id, row);
      }
    }
    return map;
  }, [attendanceRows, selectedDayId]);

  const checkedInCount = Array.from(attendanceByApp.values()).filter((r) =>
    Boolean(r.checked_in_at)
  ).length;
  const onSiteCount = Array.from(attendanceByApp.values()).filter(
    (r) => Boolean(r.checked_in_at) && !r.checked_out_at
  ).length;

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return acceptedApps.filter((app) => {
      if (!q) return true;
      return (
        app.full_name.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.roll_no.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)
      );
    });
  }, [acceptedApps, search]);

  const handleAttendance = (
    applicationId: string,
    mode: "check_in" | "check_out"
  ) => {
    if (!selectedDayId) {
      toast.error("Select an event day first.");
      return;
    }

    startTransition(async () => {
      const res = await recordAttendanceAction({
        applicationId,
        eventId: event.id,
        eventDayId: selectedDayId,
        mode,
      });

      if ("error" in res && res.error) {
        toast.error(res.error);
        setLastResult(`Error: ${res.error}`);
        return;
      }

      if ("already" in res && res.already) {
        toast.info(res.message);
        setLastResult(res.message);
        return;
      }

      if ("message" in res && res.message) {
        toast.success(`${res.message} (${res.roleName})`);
        setLastResult(`${res.message} — ${res.roleName}`);
        router.refresh();
      }
    });
  };

  useEffect(() => {
    if (!scannerActive) return;

    let cancelled = false;

    const startCamera = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const qr = new Html5Qrcode("vibeevents-qr-reader");
        scannerRef.current = qr;

        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            const now = Date.now();
            if (
              decodedText === lastScanRef.current.text &&
              now - lastScanRef.current.ts < 3000
            ) {
              return;
            }
            lastScanRef.current = { text: decodedText, ts: now };

            const parsed = decodePassPayload(decodedText);
            if (!parsed) {
              toast.error("Unrecognized QR format.");
              return;
            }
            handleAttendance(parsed.app, scanMode);
          },
          () => {}
        );
      } catch {
        toast.error("Camera access unavailable. Use manual search.");
        setScannerActive(false);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      const inst = scannerRef.current;
      scannerRef.current = null;
      if (inst) {
        void inst.stop().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerActive, scanMode, selectedDayId]);

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Events
          </Link>
          <h1 className="mt-2 font-display text-4xl tracking-[-0.02em]">
            Gate Check-In: {event.title}
          </h1>
        </div>

        <select
          aria-label="Select active event day"
          value={selectedDayId}
          onChange={(e) => setSelectedDayId(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px]"
        >
          {sortedDays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label} ({formatDate(d.day_date)} / Call {formatTime(d.call_time)})
            </option>
          ))}
        </select>
      </div>

      {/* Real DB Attendance Counters */}
      {acceptedApps.length > 0 && (
        <div className="grid grid-cols-3 border border-border divide-x divide-border bg-card">
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Accepted Roster
            </div>
            <div className="mt-1 font-display text-4xl tabular-nums">
              {acceptedApps.length}
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Checked In
            </div>
            <div className="mt-1 font-display text-4xl tabular-nums">
              {checkedInCount}
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              On Site
            </div>
            <div className="mt-1 font-display text-4xl tabular-nums">
              {onSiteCount}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5 editorial-surface p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-2xl">QR Scanner</h2>
            <div className="flex border border-border p-0.5 font-mono text-[10px] uppercase">
              <button
                type="button"
                onClick={() => setScanMode("check_in")}
                className={`px-2.5 py-1 cursor-pointer ${
                  scanMode === "check_in"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground"
                }`}
              >
                In
              </button>
              <button
                type="button"
                onClick={() => setScanMode("check_out")}
                className={`px-2.5 py-1 cursor-pointer ${
                  scanMode === "check_out"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground"
                }`}
              >
                Out
              </button>
            </div>
          </div>

          <div
            id="vibeevents-qr-reader"
            className="min-h-[260px] w-full overflow-hidden border border-border bg-background flex items-center justify-center"
          >
            {!scannerActive && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Camera paused
              </span>
            )}
          </div>

          <Button
            type="button"
            className="w-full"
            variant={scannerActive ? "outline" : "default"}
            onClick={() => setScannerActive((s) => !s)}
          >
            {scannerActive ? (
              <>
                <CameraOff className="h-3.5 w-3.5" /> Stop Camera
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" /> Start Camera
              </>
            )}
          </Button>

          {lastResult && (
            <div className="border border-foreground px-4 py-3 font-mono text-[11px]">
              {lastResult}
            </div>
          )}
        </div>

        <div className="col-span-12 lg:col-span-7 editorial-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <h2 className="font-display text-2xl">Manual Roster</h2>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, roll no, ID..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="max-h-[420px] divide-y divide-border overflow-y-auto">
            {filteredRoster.length === 0 ? (
              <p className="py-10 text-center font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                No accepted volunteers for this event
              </p>
            ) : (
              filteredRoster.map((app) => {
                const att = attendanceByApp.get(app.id);
                const checkedIn = Boolean(att?.checked_in_at);
                const checkedOut = Boolean(att?.checked_out_at);

                return (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-sm">
                          {app.full_name}
                        </span>
                        {checkedIn && !checkedOut && (
                          <span className="border border-foreground bg-foreground px-2 py-0.5 font-mono text-[9px] uppercase text-background">
                            On Site
                          </span>
                        )}
                        {checkedOut && (
                          <span className="border border-border px-2 py-0.5 font-mono text-[9px] uppercase text-muted-foreground line-through">
                            Checked Out
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {app.assigned_role?.name || "Crew"} / {app.college} ({app.roll_no})
                      </div>
                    </div>

                    <div>
                      {!checkedIn ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleAttendance(app.id, "check_in")}
                        >
                          <LogIn className="h-3 w-3" /> Check In
                        </Button>
                      ) : !checkedOut ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleAttendance(app.id, "check_out")}
                        >
                          <LogOut className="h-3 w-3" /> Check Out
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          <Check className="h-3.5 w-3.5" /> Complete
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
