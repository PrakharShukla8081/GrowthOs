"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { ApiError, api } from "@/lib/api";
import { install, installState, pushState, subscribeInstall, turnOffPush, turnOnPush, type PushState } from "./pwa";

export function InstallCard() {
  const state = useSyncExternalStore(subscribeInstall, installState, () => null);
  const text = {
    installed: "GrowthOS is installed on this device.",
    ready: "Open GrowthOS from your home screen, in its own window.",
    ios: "In Safari, tap the Share button, then Add to Home Screen. On iPhone and iPad this is also needed for notifications.",
    manual: "Use your browser's menu and choose Install app or Add to Home screen. Not every browser offers it.",
  };
  return (
    <Card>
      <CardTitle>Install the app</CardTitle>
      <CardDescription>{state ? text[state] : "Checking this browser."}</CardDescription>
      {state === "ready" && <Button className="mt-4" onClick={() => void install()}>Install GrowthOS</Button>}
      <p className="mt-3 text-sm text-muted-foreground">The app needs an internet connection. Offline, it only shows a page that says so.</p>
    </Card>
  );
}

export function PushCard({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void pushState().then(setState); }, []);

  async function act(run: () => Promise<PushState | void>, message: string) {
    setBusy(true);
    try {
      const next = await run();
      if (next) setState(next);
      if (next === "on" || next === "off" || !next) toast.success(message);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "This browser couldn't turn on notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const text: Record<PushState, string> = {
    on: "This device receives your reminders, even when GrowthOS is closed.",
    off: "Get your reminders on this device, even when GrowthOS is closed.",
    blocked: "Notifications are blocked for this site. Allow them in your browser's site settings, then come back here.",
    "needs-install": "On iPhone and iPad, add GrowthOS to your home screen first, then open it from there and turn this on.",
    unsupported: "This browser can't receive notifications. Reminders still appear under the bell in the app.",
  };
  return (
    <Card>
      <CardTitle>Notifications on this device</CardTitle>
      <CardDescription>{publicKey === null ? "Push notifications aren't set up on this server yet. Reminders will appear under the bell in the app." : state ? text[state] : "Checking this browser."}</CardDescription>
      {publicKey !== null && (state === "on" || state === "off") && (
        <div className="mt-4 flex flex-wrap gap-2">
          {state === "off" && <Button loading={busy} onClick={() => void act(() => turnOnPush(publicKey), "Notifications are on")}>Turn on notifications</Button>}
          {state === "on" && (
            <>
              <Button variant="outline" disabled={busy} onClick={() => void act(async () => void (await api("POST", "/api/push/test")), "Test sent")}>Send a test</Button>
              <Button variant="ghost" disabled={busy} onClick={() => void act(async () => { await turnOffPush(); return "off"; }, "Notifications are off on this device")}>Turn off</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
