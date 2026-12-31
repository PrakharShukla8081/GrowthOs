import { Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Chat } from "@/components/assistant/chat";
import { ConsentCard } from "@/components/assistant/consent-card";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { aiEnabled } from "@/server/ai/gemini";
import { remainingToday } from "@/server/ai/usage";
import { orNotFound } from "@/server/page";
import { getClock } from "@/server/services/activity";
import { getConversation, listConversations } from "@/server/services/assistant";
import { listGoals } from "@/server/services/goals";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "AI assistant" };

export default async function AssistantPage({ searchParams }: PageProps<"/app/assistant">) {
  const user = await requireUser();
  const [{ c }, { today }, profile] = await Promise.all([searchParams, getClock(user.id), getProfile(user.id)]);
  const id = typeof c === "string" ? c : null;
  const [list, current, usage, goals] = await Promise.all([
    listConversations(user.id), id ? orNotFound(getConversation(user.id, id)) : null, remainingToday(user.id, "CHAT", today), listGoals(user.id),
  ]);
  const usable = aiEnabled() && profile.aiAllowed;
  return (
    <>
      <PageHeader title="AI assistant" description="Plan your week and understand your progress." action={current ? <Button asChild variant="outline"><Link href="/app/assistant"><Plus aria-hidden /> New conversation</Link></Button> : undefined} />
      <div className={cn("grid items-start gap-6", list.length > 0 && "lg:grid-cols-[1fr_16rem]")}>
        <div className="min-w-0">
          {!aiEnabled() ? <Card className="max-w-2xl"><p>The AI assistant isn&apos;t set up on this server yet. The person running GrowthOS needs to add a Gemini API key.</p></Card> : !profile.aiAllowed ? <ConsentCard /> : null}
          {(usable || current) && <div className={cn(!usable && "mt-6")}><Chat key={current?.id ?? "new"} conversationId={current?.id ?? null} messages={current?.messages ?? []} goals={Object.fromEntries(goals.map((g) => [g.id, g.title]))} left={usable ? usage.left : 0} /></div>}
        </div>
        {list.length > 0 && (
          <section aria-labelledby="history" className="order-first min-w-0 lg:order-none">
            <details open={!current} className="rounded-card border bg-surface p-4 lg:p-5">
              <summary id="history" className="cursor-pointer font-semibold">Conversations ({list.length})</summary>
              <ul className="mt-2 max-h-80 divide-y overflow-y-auto">
                {list.map((x) => (
                  <li key={x.id} className="flex items-center gap-1">
                    <Link href={`/app/assistant?c=${x.id}`} aria-current={x.id === current?.id ? "page" : undefined} className="min-w-0 flex-1 truncate py-3 text-sm aria-[current=page]:font-semibold aria-[current=page]:text-primary">{x.title}</Link>
                    <ConfirmDelete trigger={<Button variant="ghost" size="icon" aria-label={`Delete conversation: ${x.title}`}><Trash2 aria-hidden /></Button>} title="Delete this conversation?" text="Its messages will be removed. Routines you created from it are kept." action="Delete conversation" path={`/api/ai/conversations/${x.id}`} done="Conversation deleted" goTo={x.id === current?.id ? "/app/assistant" : undefined} />
                  </li>
                ))}
              </ul>
              {list.length > 1 && <ConfirmDelete trigger={<Button variant="ghost" className="mt-2 text-destructive">Delete all</Button>} title="Delete every conversation?" text="All messages will be removed. This can't be undone. Routines are kept." action="Delete all" path="/api/ai/conversations" done="Conversations deleted" goTo="/app/assistant" />}
            </details>
          </section>
        )}
      </div>
    </>
  );
}
