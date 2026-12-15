import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CommandPalette } from "@/components/shared/command-palette";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { NotificationsBell } from "@/components/volunteer/notifications-bell";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import type { NotificationRow } from "@/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getCurrentUserProfile();
  if (!user) {
    redirect("/login");
  }
  if (profile?.role === "admin") {
    redirect("/admin");
  }

  const supabase = await createClient();
  const [{ data: notifications }, { data: openEvents }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("events")
      .select("title, slug")
      .eq("status", "open")
      .limit(10),
  ]);

  const extraLinks = (openEvents ?? []).map((ev) => ({
    label: ev.title,
    href: `/dashboard/events/${ev.slug}`,
    group: "Events",
  }));

  const displayName = profile?.full_name || user.email || "Volunteer";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-8">
            <BrandLogo href="/dashboard" />
            <nav className="hidden md:flex items-center gap-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <Link href="/dashboard" className="hover:text-foreground transition-colors">
                Overview
              </Link>
              <Link href="/#events" className="hover:text-foreground transition-colors">
                Public Index
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <CommandPalette role="volunteer" extraLinks={extraLinks} />
            <NotificationsBell
              initialNotifications={(notifications ?? []) as NotificationRow[]}
            />
            <ThemeToggle />

            <div className="hidden sm:flex items-center gap-2 rounded-[2px] border border-border px-2.5 py-1.5">
              <span className="flex h-5 w-5 items-center justify-center bg-foreground font-mono text-[9px] font-medium text-background">
                {getInitials(displayName)}
              </span>
              <span className="max-w-[130px] truncate font-mono text-[11px] uppercase tracking-wider">
                {displayName}
              </span>
            </div>

            <form action={signOutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                title="Sign out"
                className="border border-border"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-8">
        {children}
      </main>
    </div>
  );
}
