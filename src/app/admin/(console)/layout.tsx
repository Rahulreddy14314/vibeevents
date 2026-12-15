import { redirect } from "next/navigation";
import Link from "next/link";
import {
  CalendarRange,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CommandPalette } from "@/components/shared/command-palette";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";

export default async function AdminConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getCurrentUserProfile();
  if (!user || profile?.role !== "admin") {
    redirect("/admin/login");
  }

  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("id, title")
    .order("created_at", { ascending: false })
    .limit(10);

  const extraLinks = (events ?? []).map((e) => ({
    label: `Check-In: ${e.title}`,
    href: `/admin/events/${e.id}/checkin`,
    group: "Events",
  }));

  const navItems = [
    { href: "/admin", num: "01", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/events", num: "02", label: "Events", icon: CalendarRange },
    { href: "/admin/applications", num: "03", label: "Applications", icon: ClipboardList },
    { href: "/admin/volunteers", num: "04", label: "Volunteers", icon: Users },
    { href: "/admin/audit", num: "05", label: "Audit Log", icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-border bg-card sticky top-0 h-screen p-6">
        <div className="space-y-8">
          <div className="border-b border-border pb-5 space-y-2">
            <BrandLogo href="/admin" />
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Admin Console
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between rounded-[2px] border border-transparent px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:border-border hover:bg-background hover:text-foreground transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-[10px] opacity-55">{item.num}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-border pt-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center bg-foreground font-mono text-[10px] font-medium text-background">
              {getInitials(profile.full_name || "AD")}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-foreground">
                {profile.full_name || "Organiser"}
              </div>
              <div className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Administrator
              </div>
            </div>
          </div>

          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="sm" className="w-full">
              <LogOut className="h-3 w-3" /> Sign Out
            </Button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 border-b border-border bg-background/95">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <BrandLogo href="/admin" />
            </div>

            <div className="hidden lg:block font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Production Operations Index
            </div>

            <div className="flex items-center gap-2">
              <CommandPalette role="admin" extraLinks={extraLinks} />
              <ThemeToggle />
              <form action={signOutAction} className="lg:hidden">
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  aria-label="Sign out"
                  className="border border-border"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </form>
            </div>
          </div>

          {/* Mobile Sub-Nav */}
          <div className="flex lg:hidden items-center gap-1 overflow-x-auto border-t border-border px-4 py-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-[2px] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {item.num} {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
