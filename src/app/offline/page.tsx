import type { Metadata } from "next";
import { LogoMark } from "@/components/logo";
import { RetryButton } from "@/components/pwa/retry-button";

export const metadata: Metadata = { title: "You're offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <LogoMark className="size-10" />
      <h1 className="mt-6 text-3xl font-semibold">You&apos;re offline</h1>
      <p className="mt-3 text-muted-foreground">GrowthOS needs a connection to show and save your records. What you saved earlier is safe.</p>
      <div className="mt-7"><RetryButton /></div>
    </main>
  );
}
