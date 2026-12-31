import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { BottomNav, SidebarNav } from "@/components/shell/nav-links";
import { PushRefresh } from "@/components/pwa/pwa-start";
import { QuickAdd } from "@/components/shell/quick-add";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeButton } from "@/components/theme/theme-button";
import { ThemeSync } from "@/components/theme/theme-sync";
import { Button } from "@/components/ui/button";
import { getClock } from "@/server/services/activity";
import { unreadCount } from "@/server/services/notifications";
import { getTheme } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [theme, { today }, unread] = await Promise.all([getTheme(user.id), getClock(user.id), unreadCount(user.id)]);
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <ThemeSync saved={theme} />
      <PushRefresh />
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-surface lg:flex">
        <Link href="/app" aria-label="GrowthOS, today" className="px-6 pb-4 pt-5"><Logo /></Link>
        <SidebarNav />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b bg-background">
          <div className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-4 sm:px-6">
            <Link href="/app" aria-label="GrowthOS, today" className="lg:hidden"><Logo /></Link>
            <div className="ml-auto flex items-center gap-1">
              <QuickAdd today={today} variant="button" />
              <Button asChild variant="ghost" size="icon" className="relative">
                <Link href="/app/notifications" aria-label={unread > 0 ? `Notifications, ${unread} new` : "Notifications"}>
                  <Bell className="size-5!" aria-hidden />
                  {unread > 0 && <span aria-hidden className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold leading-none text-primary-foreground">{unread > 9 ? "9+" : unread}</span>}
                </Link>
              </Button>
              <ThemeButton persist />
              <UserMenu name={user.name} email={user.email} image={user.image} />
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-6 sm:pt-8 lg:pb-16">{children}</main>
      </div>
      <BottomNav today={today} />
    </div>
  );
}
