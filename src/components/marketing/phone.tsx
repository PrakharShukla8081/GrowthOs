import Image from "next/image";
import { cn } from "@/lib/utils";

/** Real screens from the app, taken with a sample account. Files are in public/screens. */
const SCREENS = {
  today: "The Today screen: three of five planned tasks are done, and two are left.",
  morning: "The Today screen at the start of a day, with the day's planned tasks still to do.",
  goals: "The Goals screen: 46 of 100 hours of English practice done.",
  challenge: "The Challenges screen: day 18 of a 30 day walking challenge, with 16 days done.",
  calendar: "The Calendar screen: a month of days, some complete and some partly done.",
  search: "The Add food screen: searching for dal shows calories in 100 grams and where the number comes from.",
  food: "The Nutrition screen: 1,139 of 2,000 kilocalories, with protein, carbs and fat.",
  fitness: "The Fitness screen: a weight trend over two months.",
  progress: "The Analytics screen: streaks, points and a weekly report.",
} as const;

export type Screen = keyof typeof SCREENS;

export function Phone({ screen, eager, className }: { screen: Screen; eager?: boolean; className?: string }) {
  const shared = { width: 780, height: 1560, sizes: "(min-width: 1024px) 320px, 70vw" };
  return (
    <div className={cn("overflow-hidden rounded-[2rem] border-[6px] border-foreground/85 bg-background shadow-pop dark:border-input", className)}>
      <Image {...shared} src={`/screens/${screen}-light.webp`} alt={SCREENS[screen]} loading={eager ? "eager" : "lazy"} className="h-auto w-full dark:hidden" />
      <Image {...shared} src={`/screens/${screen}-dark.webp`} alt={SCREENS[screen]} loading="lazy" className="hidden h-auto w-full dark:block" />
    </div>
  );
}
