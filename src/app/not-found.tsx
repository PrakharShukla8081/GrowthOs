import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5">
      <Link href="/" aria-label="GrowthOS home"><Logo /></Link>
      <h1 className="mt-10 text-4xl font-semibold">This page doesn&apos;t exist</h1>
      <p className="mt-3 text-muted-foreground">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild><Link href="/app">Open the app</Link></Button>
        <Button asChild variant="outline"><Link href="/">Go to the home page</Link></Button>
      </div>
    </main>
  );
}
