import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { Questions } from "@/components/marketing/questions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Pricing", description: "GrowthOS is free during its initial launch. No card is needed to sign up.", path: "/pricing" });

const INCLUDED = [
  "Goals, routines, challenges and calendar",
  "Food diary with over 3,300 foods, and your own foods",
  "Weight, workouts, water and sleep",
  "Notes, reports and downloads",
  "Reminders on your phone or computer",
  "AI plans and food photos, with a daily limit",
];

const QA = [
  { q: "What happens to my records if paid plans arrive?", a: "They stay yours. You can download all your data from Settings at any time." },
  { q: "Why is there a limit on AI?", a: "It keeps the AI features available to everyone. The limit resets every day, and the rest of the app doesn't depend on it." },
];

export default function PricingPage() {
  return (
    <Article title="Free during launch" intro="Every feature that has been released is included. There is nothing to pay and no card to enter.">
      <div className="grid max-w-4xl items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <Card className="border-primary">
          <CardTitle>Launch plan</CardTitle>
          <p className="mt-3 font-display text-5xl font-semibold">Free</p>
          <ul className="mt-5 divide-y border-y">{INCLUDED.map((i) => <li key={i} className="py-2.5">{i}</li>)}</ul>
          <Button asChild className="mt-6 w-full"><Link href="/signup">Create a free account</Link></Button>
        </Card>
        <Card>
          <CardTitle>Paid plans</CardTitle>
          <p className="mt-3 text-muted-foreground">Not decided yet. If paid plans are introduced, their prices and what they include will be listed on this page first.</p>
        </Card>
      </div>
      <h2 className="mb-6 mt-16 text-3xl font-semibold">Questions about price</h2>
      <Questions items={QA} />
    </Article>
  );
}
