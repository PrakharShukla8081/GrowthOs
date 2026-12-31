"use client";
import { LoaderCircle, SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/server/services/assistant";
import { ProposalCard } from "./proposal-card";

const IDEAS = ["Create a schedule for my goals", "I have two hours after work. Organise my study and fitness.", "Analyse my weekly progress", "Suggest improvements based on my goals"];

export function Chat({ conversationId, messages, goals, left }: { conversationId: string | null; messages: ChatMessage[]; goals: Record<string, string>; left: number }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  // The sent message stays on screen until the saved copy arrives.
  const shown = waiting !== null && messages.at(-2)?.content !== waiting ? waiting : null;
  useEffect(() => { if (messages.length > 0 || shown) end.current?.scrollIntoView({ block: "end" }); }, [messages.length, shown]);

  async function send(message: string) {
    const value = message.trim();
    if (!value || busy) return;
    setWaiting(value);
    setText("");
    setError("");
    setBusy(true);
    try {
      const r = await api<{ conversationId: string }>("POST", "/api/ai/chat", { conversationId, message: value });
      if (!conversationId) router.replace(`/app/assistant?c=${r.conversationId}`, { scroll: false });
      router.refresh();
    } catch (e) {
      // Nothing was saved, so the words go back into the box.
      setText(value);
      setWaiting(null);
      setError(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : "The assistant didn't answer. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const [busy, setBusy] = useState(false);
  const bubble = "max-w-[85%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5";

  return (
    <div>
      <ol aria-label="Conversation" className="space-y-4">
        {messages.length === 0 && !shown && (
          <li>
            <p className="text-muted-foreground">Ask for a plan or a look at your week. A plan becomes real routines only after you review and confirm it.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">{IDEAS.map((i) => <li key={i}><button type="button" disabled={left === 0} onClick={() => void send(i)} className="min-h-14 w-full rounded-card border bg-surface px-4 py-3 text-left text-sm font-medium hover:border-primary disabled:opacity-55">{i}</button></li>)}</ul>
          </li>
        )}
        {messages.map((m) => (
          <li key={m.id} className={cn(m.role === "USER" && "flex justify-end")}>
            {m.role === "USER" ? <p className={cn(bubble, "bg-primary text-primary-foreground")}>{m.content}</p> : (
              <div><p className={cn(bubble, "border bg-surface sm:max-w-2xl")}>{m.content}</p>{m.proposal && m.proposalStatus && <div className="max-w-2xl"><ProposalCard key={m.proposalStatus} messageId={m.id} proposal={m.proposal} status={m.proposalStatus} goals={goals} /></div>}</div>
            )}
          </li>
        ))}
        {shown && <li className="flex justify-end"><p className={cn(bubble, "bg-primary text-primary-foreground")}>{shown}</p></li>}
        {busy && <li role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden /> Thinking. This can take up to a minute.</li>}
      </ol>
      <div ref={end} className="h-4 scroll-mb-60" />
      <form className="sticky bottom-20 rounded-card border bg-surface p-3 shadow-card lg:bottom-4" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <FormAlert>{error}</FormAlert>
        <div className={cn("flex items-end gap-2", error && "mt-2")}>
          <Textarea aria-label="Message" rows={1} maxLength={2000} className="field-sizing-content max-h-40 min-h-11" placeholder="Ask about your plan or progress" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} />
          <Button type="submit" size="icon" aria-label="Send" disabled={busy || !text.trim() || left === 0}><SendHorizontal aria-hidden /></Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{left === 0 ? "You've used today's messages. They reset at midnight." : `${left} messages left today.`} AI can be wrong, and it doesn&apos;t give medical advice.</p>
      </form>
    </div>
  );
}
