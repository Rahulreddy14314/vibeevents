"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  ArrowUpRight,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  QrCode,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";

export interface CommandItemLink {
  label: string;
  href: string;
  group: string;
  keywords?: string;
}

export function CommandPalette({
  role = "volunteer",
  extraLinks = [],
}: {
  role?: "volunteer" | "admin";
  extraLinks?: CommandItemLink[];
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  const baseLinks: CommandItemLink[] =
    role === "admin"
      ? [
          { label: "Admin Overview", href: "/admin", group: "Navigation" },
          { label: "Manage Events", href: "/admin/events", group: "Navigation" },
          { label: "Applications", href: "/admin/applications", group: "Navigation" },
          { label: "Volunteers", href: "/admin/volunteers", group: "Navigation" },
          { label: "Audit Log", href: "/admin/audit", group: "Navigation" },
          { label: "Public Index", href: "/", group: "General" },
        ]
      : [
          { label: "Volunteer Overview", href: "/dashboard", group: "Navigation" },
          { label: "Open Events", href: "/#events", group: "Navigation" },
          { label: "Public Index", href: "/", group: "General" },
        ];

  const allLinks = [...baseLinks, ...extraLinks];

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden sm:inline-flex items-center gap-2 rounded-[2px] border border-border bg-transparent px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
      >
        <Search className="h-3 w-3" />
        <span>Index</span>
        <kbd className="border-l border-border pl-2 font-mono text-[10px]">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-[15vh] px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-[2px] border border-border bg-background"
            onClick={(e) => e.stopPropagation()}
          >
            <Command label="Command Menu">
              <div className="flex items-center border-b border-border px-4">
                <Search className="mr-3 h-4 w-4 text-muted-foreground" />
                <Command.Input
                  placeholder="Jump to page or event..."
                  className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  autoFocus
                />
              </div>
              <Command.List className="max-h-72 overflow-y-auto p-2">
                <Command.Empty className="py-8 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  No matching routes
                </Command.Empty>
                {["Navigation", "Events", "General"].map((groupName) => {
                  const items = allLinks.filter((l) => l.group === groupName);
                  if (!items.length) return null;
                  return (
                    <Command.Group
                      key={groupName}
                      heading={groupName}
                      className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
                    >
                      {items.map((item) => (
                        <Command.Item
                          key={item.href + item.label}
                          value={`${item.label} ${item.keywords ?? ""}`}
                          onSelect={() => navigate(item.href)}
                          className="mt-1 flex cursor-pointer items-center justify-between rounded-[2px] px-3 py-2.5 text-sm text-foreground aria-selected:bg-foreground aria-selected:text-background"
                        >
                          <span className="flex items-center gap-2.5">
                            {item.href.includes("checkin") ? (
                              <QrCode className="h-3.5 w-3.5" />
                            ) : item.href.includes("events") ? (
                              <Calendar className="h-3.5 w-3.5" />
                            ) : item.href.includes("applications") ? (
                              <ClipboardList className="h-3.5 w-3.5" />
                            ) : item.href.includes("volunteers") ? (
                              <Users className="h-3.5 w-3.5" />
                            ) : item.href.includes("audit") ? (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            ) : (
                              <LayoutDashboard className="h-3.5 w-3.5" />
                            )}
                            <span>{item.label}</span>
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </Command.Item>
                      ))}
                    </Command.Group>
                  );
                })}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
