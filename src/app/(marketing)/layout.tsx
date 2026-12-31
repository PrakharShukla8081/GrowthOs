import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeButton } from "@/components/theme/theme-button";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/features", label: "Features" },
  { href: "/guides", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
];

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-1 px-5 py-4">
        <Link href="/" aria-label="GrowthOS home" className="mr-auto py-2"><Logo /></Link>
        <nav aria-label="Main" className="mr-3 hidden gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-control px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">{l.label}</Link>
          ))}
        </nav>
        <ThemeButton />
        <Button asChild variant="ghost" className="px-3"><Link href="/login">Log in</Link></Button>
        <Button asChild className="hidden sm:inline-flex"><Link href="/signup">Create account</Link></Button>
      </header>
      <nav aria-label="Pages" className="flex justify-between border-b px-3 md:hidden">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="px-2 py-3 text-sm font-medium text-muted-foreground hover:text-foreground">{l.label}</Link>
        ))}
      </nav>
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
            {[...LINKS, { href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }].map((l) => (
              <Link key={l.href} href={l.href} className="py-2.5 text-sm text-muted-foreground hover:text-foreground">{l.label}</Link>
            ))}
          </nav>
          <p className="w-full text-sm text-muted-foreground">GrowthOS is for general tracking and planning. It does not give medical advice.</p>
        </div>
      </footer>
    </div>
  );
}
