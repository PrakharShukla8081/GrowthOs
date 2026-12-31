import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MarkRead } from "@/components/shell/mark-read";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatLocalDate, minuteIn, todayIn } from "@/lib/dates";
import { toTime } from "@/lib/format";
import { getClock } from "@/server/services/activity";
import { listNotifications } from "@/server/services/notifications";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const [list, { timezone }] = await Promise.all([listNotifications(user.id), getClock(user.id)]);
  const link = "font-medium text-primary underline underline-offset-4";
  return (
    <>
      <PageHeader title="Notifications" description="Reminders and summaries from the last 90 days." />
      {list.some((n) => !n.read) && <MarkRead />}
      {list.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing here yet"><p>Add a reminder time to a <Link href="/app/routines" className={link}>routine</Link>, and choose what you want to hear about in <Link href="/app/settings" className={link}>Settings</Link>.</p></EmptyState>
      ) : (
        <Card className="max-w-3xl">
          <ul className="divide-y">
            {list.map((n) => {
              const at = new Date(n.createdAt);
              return (
                <li key={n.id}>
                  <Link href={n.href ?? "/app"} className="flex gap-3 py-3.5">
                    <span aria-hidden className={`mt-2 size-2 shrink-0 rounded-full ${n.read ? "" : "bg-primary"}`} />
                    <span className="min-w-0"><span className="block break-words font-medium">{n.title}{!n.read && <span className="sr-only">, new</span>}</span><span className="block break-words">{n.body}</span><span className="block text-sm text-muted-foreground">{formatLocalDate(todayIn(timezone, at), { day: "numeric", month: "short" })}, {toTime(minuteIn(timezone, at))}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
