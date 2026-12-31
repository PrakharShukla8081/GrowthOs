import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { Phone } from "@/components/marketing/phone";
import { Button } from "@/components/ui/button";
import { MODULE_GROUPS } from "@/lib/modules";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Features",
  description: "Goals, habits, challenges, fitness, an Indian and international food diary, notes, analytics and AI planning in one private app.",
  path: "/features",
});

export default function FeaturesPage() {
  return (
    <Article title="One place for the things you want to get better at" intro="Goals, routines, food, fitness and notes work together, so one entry shows up everywhere it matters.">
      {MODULE_GROUPS.map((g) => (
        <section key={g.title} className="grid gap-10 border-t py-12 lg:grid-cols-[1fr_18rem] lg:gap-20 lg:py-16">
          <div>
            <h2 className="text-3xl font-semibold sm:text-4xl">{g.title}</h2>
            <p className="mt-3 max-w-prose text-lg text-muted-foreground">{g.text}</p>
            <dl className="mt-8 space-y-6">
              {g.items.map((m) => (
                <div key={m.name}>
                  <dt className="text-lg font-semibold">{m.name}</dt>
                  <dd className="mt-1 max-w-prose text-muted-foreground">{m.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Phone screen={g.screen} className="w-64 justify-self-center lg:w-72 lg:self-start" />
        </section>
      ))}
      <section className="border-t pt-12">
        <h2 className="text-3xl font-semibold">Try it with one routine</h2>
        <p className="mt-3 max-w-prose text-lg text-muted-foreground">Free during launch, with everything on this page included.</p>
        <Button asChild size="lg" className="mt-6"><Link href="/signup">Create a free account</Link></Button>
      </section>
    </Article>
  );
}
