import Link from "next/link";
import { cn } from "@/lib/utils";

/** Filters kept in the address, so they survive a refresh and the back button. */
export const LinkTabs = ({ label, tabs }: { label: string; tabs: { href: string; label: string; active: boolean }[] }) => (
  <nav aria-label={label} className="-mx-4 mb-5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-1">
    <ul className="flex w-max gap-1.5">
      {tabs.map((t) => (
        <li key={t.href}>
          <Link href={t.href} scroll={false} aria-current={t.active ? "page" : undefined} className={cn("flex h-11 items-center rounded-control border px-3.5 text-sm font-medium md:h-9", t.active ? "border-primary bg-primary-soft text-primary" : "bg-surface text-muted-foreground hover:text-foreground")}>
            {t.label}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
