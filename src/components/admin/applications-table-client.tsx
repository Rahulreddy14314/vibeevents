"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ArrowUpRight,
  Check,
  Clock,
  Columns,
  Download,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  bulkUpdateApplicationsAction,
  getAdminSignedIdUrls,
  reviewApplicationAction,
} from "@/app/actions/admin";
import { YEAR_OF_STUDY_OPTIONS } from "@/lib/config";
import { escapeCsvCell, formatDate, formatTime } from "@/lib/utils";
import type {
  ApplicationDayStatus,
  ApplicationWithRelations,
  EventWithRelations,
} from "@/types/database";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/radix-controls";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ApplicationsTableClient({
  applications,
  events,
}: {
  applications: ApplicationWithRelations[];
  events: EventWithRelations[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColMenu, setShowColMenu] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const [activeApp, setActiveApp] = useState<ApplicationWithRelations | null>(
    null
  );
  const [signedUrls, setSignedUrls] = useState<{
    collegeIdUrl: string | null;
    govtIdUrl: string | null;
  }>({ collegeIdUrl: null, govtIdUrl: null });
  const [loadingIds, setLoadingIds] = useState(false);
  const [assignedRoleId, setAssignedRoleId] = useState<string>("");
  const [adminNotes, setAdminNotes] = useState("");
  const [adminMessage, setAdminMessage] = useState("");
  const [dayStatuses, setDayStatuses] = useState<
    Record<string, ApplicationDayStatus>
  >({});

  const colleges = useMemo(
    () => Array.from(new Set(applications.map((a) => a.college))).sort(),
    [applications]
  );

  const availableRoles = useMemo(() => {
    const list = events.flatMap((e) =>
      (e.event_roles ?? []).map((r) => ({ ...r, eventTitle: e.title }))
    );
    return eventFilter === "all"
      ? list
      : list.filter((r) => r.event_id === eventFilter);
  }, [events, eventFilter]);

  const availableDays = useMemo(() => {
    const list = events.flatMap((e) =>
      (e.event_days ?? []).map((d) => ({ ...d, eventTitle: e.title }))
    );
    return eventFilter === "all"
      ? list
      : list.filter((d) => d.event_id === eventFilter);
  }, [events, eventFilter]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (eventFilter !== "all" && a.event_id !== eventFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (collegeFilter !== "all" && a.college !== collegeFilter) return false;
      if (yearFilter !== "all" && a.year_of_study !== yearFilter) return false;
      if (
        dayFilter !== "all" &&
        !(a.application_days ?? []).some((d) => d.event_day_id === dayFilter)
      )
        return false;
      if (
        roleFilter !== "all" &&
        a.assigned_role_id !== roleFilter &&
        !(a.preferred_role_ids ?? []).includes(roleFilter)
      )
        return false;
      if (q) {
        const hay =
          `${a.full_name} ${a.email} ${a.college} ${a.roll_no} ${a.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    applications,
    search,
    eventFilter,
    statusFilter,
    collegeFilter,
    yearFilter,
    dayFilter,
    roleFilter,
  ]);

  const openDrawer = async (app: ApplicationWithRelations) => {
    setActiveApp(app);
    setAssignedRoleId(
      app.assigned_role_id || app.preferred_role_ids?.[0] || ""
    );
    setAdminNotes(app.admin_notes ?? "");
    setAdminMessage(app.admin_message ?? "");
    const map: Record<string, ApplicationDayStatus> = {};
    for (const d of app.application_days ?? []) {
      map[d.event_day_id] = d.status;
    }
    setDayStatuses(map);
    setSignedUrls({ collegeIdUrl: null, govtIdUrl: null });
    setLoadingIds(true);
    try {
      const urls = await getAdminSignedIdUrls(app.id);
      setSignedUrls(urls);
    } catch {
      // Ignore signed URL failure for seed placeholders
    } finally {
      setLoadingIds(false);
    }
  };

  const handleReviewSubmit = (
    nextStatus: "accepted" | "waitlisted" | "rejected"
  ) => {
    if (!activeApp) return;
    startTransition(async () => {
      const dayPayload = Object.entries(dayStatuses).map(
        ([event_day_id, status]) => ({
          event_day_id,
          status:
            nextStatus === "accepted" && status === "available"
              ? ("confirmed" as const)
              : status,
        })
      );

      const res = await reviewApplicationAction({
        applicationId: activeApp.id,
        status: nextStatus,
        assigned_role_id:
          nextStatus === "accepted" ? assignedRoleId || null : null,
        admin_notes: adminNotes,
        admin_message: adminMessage,
        day_statuses: dayPayload,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(`Application marked ${nextStatus}.`);
      setActiveApp(null);
      router.refresh();
    });
  };

  const checkedIds = Object.keys(selectedIds).filter((id) => selectedIds[id]);

  const handleBulk = (status: "accepted" | "waitlisted" | "rejected") => {
    if (!checkedIds.length) return;
    startTransition(async () => {
      const res = await bulkUpdateApplicationsAction(checkedIds, status);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`Updated ${res.count} applications to ${status}.`);
      setSelectedIds({});
      router.refresh();
    });
  };

  const exportCsv = () => {
    const headers = [
      "Application ID",
      "Event",
      "Status",
      "Full Name",
      "Email",
      "Phone",
      "College",
      "Course",
      "Year",
      "Roll No",
      "Assigned Role",
      "T-Shirt",
      "Submitted At",
    ];
    const rows = filteredData.map((a) => [
      a.id,
      a.events?.title ?? "",
      a.status,
      a.full_name,
      a.email,
      a.phone,
      a.college,
      a.course,
      a.year_of_study,
      a.roll_no,
      a.assigned_role?.name ?? "",
      a.tshirt_size,
      a.created_at,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vibeevents-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnDef<ApplicationWithRelations>[] = [
    {
      id: "select",
      header: () => (
        <Checkbox
          checked={
            filteredData.length > 0 &&
            filteredData.every((r) => selectedIds[r.id])
          }
          onCheckedChange={(v) => {
            const next: Record<string, boolean> = {};
            if (v) filteredData.forEach((r) => (next[r.id] = true));
            setSelectedIds(next);
          }}
        />
      ),
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={Boolean(selectedIds[row.original.id])}
            onCheckedChange={(v) =>
              setSelectedIds((p) => ({ ...p, [row.original.id]: Boolean(v) }))
            }
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "full_name",
      header: ({ column }) => (
        <button
          type="button"
          className="inline-flex items-center gap-1 cursor-pointer"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Volunteer <ArrowUpDown className="h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">
            {row.original.full_name}
          </div>
          <div className="font-mono text-[10px] text-muted-foreground">
            {row.original.email}
          </div>
        </div>
      ),
    },
    {
      id: "event",
      accessorFn: (row) => row.events?.title ?? "",
      header: "Event",
      cell: ({ row }) => (
        <span className="text-xs">{row.original.events?.title ?? "—"}</span>
      ),
    },
    {
      accessorKey: "college",
      header: "College",
      cell: ({ row }) => (
        <div>
          <div className="text-xs">{row.original.college}</div>
          <div className="font-mono text-[10px] text-muted-foreground">
            {row.original.year_of_study} / {row.original.course}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "role",
      header: "Department",
      cell: ({ row }) => {
        const assigned = row.original.assigned_role?.name;
        if (assigned) {
          return (
            <span className="font-mono text-[11px] text-foreground">
              {assigned}
            </span>
          );
        }
        const prefId = row.original.preferred_role_ids?.[0];
        const prefName = row.original.events?.event_roles?.find(
          (r) => r.id === prefId
        )?.name;
        return (
          <span className="font-mono text-[11px] text-muted-foreground">
            {prefName ? `Pref: ${prefName}` : "—"}
          </span>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Submitted",
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatDate(row.original.created_at)}
        </span>
      ),
    },
  ];

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const activeEventRoles = activeApp?.events?.event_roles ?? [];
  const activeAppDays = [...(activeApp?.application_days ?? [])].sort((a, b) =>
    (a.event_days?.day_date ?? "").localeCompare(b.event_days?.day_date ?? "")
  );

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            03 / Review Queue
          </span>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-[-0.03em]">
            Applications
            {filteredData.length > 0 ? ` (${filteredData.length})` : ""}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowColMenu((s) => !s)}
            >
              <Columns className="h-3 w-3" /> Columns
            </Button>
            {showColMenu && (
              <div className="absolute right-0 top-10 z-30 w-48 border border-border bg-background p-3 space-y-2">
                {table
                  .getAllColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => (
                    <label
                      key={col.id}
                      className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      <Checkbox
                        checked={col.getIsVisible()}
                        onCheckedChange={(v) => col.toggleVisibility(Boolean(v))}
                      />
                      <span>{col.id}</span>
                    </label>
                  ))}
              </div>
            )}
          </div>

          <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3 w-3" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="editorial-surface p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, roll no..."
            className="pl-9"
          />
        </div>

        <select
          aria-label="Filter by event"
          value={eventFilter}
          onChange={(e) => {
            setEventFilter(e.target.value);
            setDayFilter("all");
            setRoleFilter("all");
          }}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px]"
        >
          <option value="all">All Events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px]"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
        </select>

        <select
          aria-label="Filter by college"
          value={collegeFilter}
          onChange={(e) => setCollegeFilter(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px]"
        >
          <option value="all">All Colleges</option>
          {colleges.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by year"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px]"
        >
          <option value="all">All Years</option>
          {YEAR_OF_STUDY_OPTIONS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px] lg:col-span-3"
        >
          <option value="all">All Departments</option>
          {availableRoles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.eventTitle})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by day"
          value={dayFilter}
          onChange={(e) => setDayFilter(e.target.value)}
          className="h-10 rounded-[2px] border border-border bg-card px-3 font-mono text-[11px] lg:col-span-3"
        >
          <option value="all">All Dates</option>
          {availableDays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label} ({d.eventTitle})
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Action Bar */}
      {checkedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-foreground bg-card px-4 py-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-foreground">
            {checkedIds.length} Selected
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handleBulk("accepted")}
            >
              Accept Selected
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => handleBulk("waitlisted")}
            >
              Waitlist
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={isPending}
              onClick={() => handleBulk("rejected")}
            >
              Reject
            </Button>
          </div>
        </div>
      )}

      {/* Hairline Data Table */}
      <div className="editorial-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-background font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3.5 font-medium">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-border">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-12 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground"
                  >
                    No applications found
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => void openDrawer(row.original)}
                    className="cursor-pointer transition-colors hover:bg-muted/60"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3.5 align-middle">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right-Hand Side Drawer */}
      <Dialog
        open={Boolean(activeApp)}
        onOpenChange={(open) => !open && setActiveApp(null)}
      >
        <DialogContent variant="drawer">
          {activeApp && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-3">
                  <DialogTitle>{activeApp.full_name}</DialogTitle>
                  <StatusBadge status={activeApp.status} />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {activeApp.events?.title} / {activeApp.college} ({activeApp.year_of_study})
                </p>
              </DialogHeader>

              <div className="space-y-6 text-xs pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-border p-4 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground pb-1 border-b border-border">
                      Contact &amp; Academics
                    </div>
                    <div>Email: {activeApp.email}</div>
                    <div>
                      Phone / WA: {activeApp.phone} / {activeApp.whatsapp}
                    </div>
                    <div>
                      DOB / Gender: {formatDate(activeApp.dob)} / {activeApp.gender}
                    </div>
                    <div>City: {activeApp.city}</div>
                    <div>
                      Course: {activeApp.course} / Roll: {activeApp.roll_no}
                    </div>
                    <div>
                      Tee: {activeApp.tshirt_size} / Diet: {activeApp.dietary}
                    </div>
                  </div>

                  <div className="border border-border p-4 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground pb-1 border-b border-border">
                      Emergency &amp; IDs
                    </div>
                    <div>
                      Emergency: {activeApp.emergency_name} ({activeApp.emergency_relation}) /{" "}
                      {activeApp.emergency_phone}
                    </div>
                    <div>Skills: {(activeApp.skills ?? []).join(", ")}</div>
                    <div>Medical: {activeApp.medical_notes || "None"}</div>
                    <div>Prior: {activeApp.prior_experience || "None"}</div>
                    <div className="pt-2 flex flex-wrap gap-2">
                      {loadingIds ? (
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" /> Loading IDs
                        </span>
                      ) : (
                        <>
                          {signedUrls.collegeIdUrl ? (
                            <a
                              href={signedUrls.collegeIdUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 border border-border px-2.5 py-1 font-mono text-[10px] uppercase hover:border-foreground"
                            >
                              College ID <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              College ID: {activeApp.college_id_url}
                            </span>
                          )}
                          {signedUrls.govtIdUrl ? (
                            <a
                              href={signedUrls.govtIdUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 border border-border px-2.5 py-1 font-mono text-[10px] uppercase hover:border-foreground"
                            >
                              Govt ID <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              Govt ID: {activeApp.govt_id_url}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border border-border p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1.5">
                    Statement of Interest
                  </div>
                  <p className="leading-relaxed text-foreground">
                    {activeApp.why_volunteer}
                  </p>
                </div>

                {/* Day-by-Day Confirm / Decline */}
                <div className="space-y-2.5">
                  <Label>Day-by-Day Confirmation</Label>
                  <div className="grid gap-2.5">
                    {activeAppDays.map((d) => {
                      const current = dayStatuses[d.event_day_id] ?? d.status;
                      return (
                        <div
                          key={d.event_day_id}
                          className="flex items-center justify-between gap-3 border border-border p-3"
                        >
                          <div>
                            <div className="font-medium">{d.event_days?.label}</div>
                            {d.event_days && (
                              <div className="font-mono text-[10px] text-muted-foreground">
                                {formatDate(d.event_days.day_date)} / Call{" "}
                                {formatTime(d.event_days.call_time)}
                              </div>
                            )}
                          </div>
                          <select
                            value={current}
                            onChange={(e) =>
                              setDayStatuses((prev) => ({
                                ...prev,
                                [d.event_day_id]: e.target
                                  .value as ApplicationDayStatus,
                              }))
                            }
                            className="rounded-[2px] border border-border bg-card px-2.5 py-1.5 font-mono text-[10px] uppercase"
                          >
                            <option value="available">available</option>
                            <option value="confirmed">confirmed</option>
                            <option value="declined">declined</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Role Assignment + Notes + Message */}
                <div className="space-y-4 border-t border-border pt-4">
                  <div className="space-y-1.5">
                    <Label>Assign Final Department (required to Accept)</Label>
                    <select
                      value={assignedRoleId}
                      onChange={(e) => setAssignedRoleId(e.target.value)}
                      className="flex h-10 w-full rounded-[2px] border border-border bg-card px-3 text-sm"
                    >
                      <option value="">-- Select Department --</option>
                      {activeEventRoles.map((r) => {
                        const prefRank = (activeApp.preferred_role_ids ?? []).indexOf(
                          r.id
                        );
                        return (
                          <option key={r.id} value={r.id}>
                            {r.name}
                            {prefRank !== -1 ? ` (Pref 0${prefRank + 1})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Message to Volunteer</Label>
                    <Input
                      value={adminMessage}
                      onChange={(e) => setAdminMessage(e.target.value)}
                      placeholder="Report at Gate 3 backstage entrance."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Internal Notes (Private)</Label>
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Internal evaluation notes..."
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isPending}
                    onClick={() => handleReviewSubmit("rejected")}
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleReviewSubmit("waitlisted")}
                  >
                    <Clock className="h-3.5 w-3.5" /> Waitlist
                  </Button>
                  <Button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleReviewSubmit("accepted")}
                  >
                    {isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    Accept &amp; Issue Pass
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
