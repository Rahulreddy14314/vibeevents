"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { markNotificationReadAction } from "@/app/actions/volunteer";
import type { NotificationRow } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function NotificationsBell({
  initialNotifications,
}: {
  initialNotifications: NotificationRow[];
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>(initialNotifications);
  const [, startTransition] = useTransition();

  const unreadCount = items.filter((n) => !n.read).length;

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    startTransition(async () => {
      await markNotificationReadAction();
    });
  };

  const markOneRead = (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    startTransition(async () => {
      await markNotificationReadAction(id);
    });
    setOpen(false);
  };

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Notifications (${unreadCount} unread)`}
        onClick={() => setOpen((o) => !o)}
        className="relative border border-border"
      >
        <Bell className="h-3.5 w-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[2px] bg-foreground px-1 font-mono text-[9px] font-medium text-background">
            {unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 w-80 sm:w-96 rounded-[2px] border border-border bg-background p-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-foreground">
                Notices ({unreadCount} unread)
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              )}
            </div>

            <div className="mt-2 max-h-80 divide-y divide-border overflow-y-auto">
              {items.length === 0 ? (
                <p className="py-8 text-center font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  No notices yet
                </p>
              ) : (
                items.map((n) => (
                  <Link
                    key={n.id}
                    href={n.link || "/dashboard"}
                    onClick={() => markOneRead(n.id)}
                    className={`block py-3 px-2 transition-colors hover:bg-muted ${
                      n.read ? "opacity-60" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-foreground">
                        {n.title}
                      </span>
                      {!n.read && (
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 bg-foreground" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {n.body}
                    </p>
                    <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {formatDate(n.created_at)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
