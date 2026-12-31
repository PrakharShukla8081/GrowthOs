import {
  BookOpen, CalendarDays, ChartNoAxesColumn, Dumbbell, House, Repeat2, Sparkles, Target, Trophy, Utensils, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV: { heading: string | null; items: NavItem[] }[] = [
  {
    heading: null,
    items: [
      { href: "/app", label: "Today", icon: House },
      { href: "/app/goals", label: "Goals", icon: Target },
      { href: "/app/routines", label: "Routines", icon: Repeat2 },
      { href: "/app/challenges", label: "Challenges", icon: Trophy },
      { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    heading: "Body",
    items: [
      { href: "/app/nutrition", label: "Nutrition", icon: Utensils },
      { href: "/app/fitness", label: "Fitness", icon: Dumbbell },
    ],
  },
  {
    heading: "Mind",
    items: [
      { href: "/app/notes", label: "Notes", icon: BookOpen },
      { href: "/app/analytics", label: "Analytics", icon: ChartNoAxesColumn },
      { href: "/app/assistant", label: "AI assistant", icon: Sparkles },
    ],
  },
];
/** Phones get these three as tabs and the rest under More. */
export const NAV_ITEMS = NAV.flatMap((g) => g.items);
export const isActive = (pathname: string, href: string) =>
  href === "/app" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
