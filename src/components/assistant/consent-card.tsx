"use client";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useAction } from "@/hooks/use-action";

/** Shown before any AI feature is used for the first time. */
export function ConsentCard() {
  const { run, pending } = useAction();
  return (
    <Card className="max-w-2xl">
      <Sparkles className="size-6 text-primary" aria-hidden />
      <CardTitle className="mt-3">Turn on AI features</CardTitle>
      <p className="mt-2 text-muted-foreground">They use Google&apos;s Gemini. When you use one, this is sent to Google:</p>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-primary">
        <li><span className="font-medium">Assistant:</span> your messages, active goals, routines and weekly totals, including workouts, weight change and average calories</li>
        <li><span className="font-medium">Food photos:</span> the photo and the note you add. GrowthOS doesn&apos;t keep the photo.</li>
      </ul>
      <p className="mt-3 text-muted-foreground">Your name, email, notes and food diary entries are never sent. Google handles what it receives under its own terms. You can turn this off in Settings at any time.</p>
      <Button className="mt-5" loading={pending} onClick={() => void run("PUT", "/api/ai/consent", { allowed: true })}>Turn on AI features</Button>
    </Card>
  );
}
export function AiSwitch({ allowed }: { allowed: boolean }) {
  const { run, pending } = useAction();
  return <Button variant="outline" loading={pending} onClick={() => void run("PUT", "/api/ai/consent", { allowed: !allowed }, allowed ? "AI features are off" : "AI features are on")}>{allowed ? "Turn off AI features" : "Turn on AI features"}</Button>;
}
