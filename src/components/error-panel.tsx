"use client";
import { CircleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export function ErrorPanel({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="mx-auto max-w-lg px-5 py-16">
      <CircleAlert className="size-7 text-destructive" aria-hidden />
      <h1 className="mt-4 text-2xl font-semibold">This page couldn&apos;t load</h1>
      <p className="mt-2 text-muted-foreground">Your saved data isn&apos;t affected. Try again, and if it keeps happening, wait a few minutes.</p>
      {error.digest && <p className="mt-2 text-sm text-muted-foreground">Error reference: {error.digest}</p>}
      <Button className="mt-6" onClick={reset}>Try again</Button>
    </div>
  );
}
