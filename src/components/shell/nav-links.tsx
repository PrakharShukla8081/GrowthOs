"use client";
import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { NAV, NAV_ITEMS, isActive, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { QuickAdd } from "./quick-add";

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="App" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
      {NAV.map((group) => (
        <div key={group.heading ?? "main"}>
          {group.heading && <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">{group.heading}</p>}
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const on = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={on ? "page" : undefined} className={cn("flex h-10 items-center gap-3 rounded-control px-3 text-sm", on ? "bg-primary-soft font-semibold text-primary" : "text-foreground hover:bg-surface-2")}>
                    <Icon className="size-[1.125rem]" aria-hidden /> {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const tab = "flex h-16 flex-col items-center justify-center gap-1 text-xs";

function Tab({ item, pathname }: { item: NavItem; pathname: string }) {
  const on = isActive(pathname, item.href);
  return (
    <Link href={item.href} aria-current={on ? "page" : undefined} className={cn(tab, on ? "font-semibold text-primary" : "text-muted-foreground")}>
      <item.icon className="size-5" strokeWidth={on ? 2.4 : 1.8} aria-hidden /> {item.label}
    </Link>
  );
}

/** Phones and tablets: two main tabs, quick add, one more tab, then everything else. */
export function BottomNav({ today }: { today: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [home, goals, routines, ...rest] = NAV_ITEMS;
  const inMore = rest.some((i) => isActive(pathname, i.href));
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        <Tab item={home!} pathname={pathname} />
        <Tab item={goals!} pathname={pathname} />
        <QuickAdd today={today} variant="tab" />
        <Tab item={routines!} pathname={pathname} />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={cn(tab, inMore ? "font-semibold text-primary" : "text-muted-foreground")}>
            <Ellipsis className="size-5" aria-hidden /> More
          </DialogTrigger>
          <DialogContent title="More">
            <ul className="grid grid-cols-2 gap-2">
              {rest.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)} aria-current={isActive(pathname, href) ? "page" : undefined} className="flex h-14 items-center gap-3 rounded-control border px-3.5 text-sm font-medium aria-[current=page]:border-primary aria-[current=page]:text-primary">
                    <Icon className="size-5" aria-hidden /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      </div>
    </nav>
  );
}
