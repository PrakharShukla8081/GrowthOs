import Link from "next/link";
import { GrowthRings } from "@/components/marketing/growth-rings";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";
import { SITE, appUrl } from "@/lib/site";

export const metadata = pageMeta({ title: "GrowthOS: goals, routines, food and fitness in one place", description: SITE.description, path: "/" });

const RULES = [
  { title: "Rest days aren't failures", text: "Plan the gym for Monday, Wednesday and Friday, or simply three times a week. Days you didn't plan are never marked as missed." },
  { title: "A missed day doesn't erase the good ones", text: "Your history stays as it happened. GrowthOS helps you pick up again tomorrow." },
  { title: "Your records are only yours", text: "There is no public feed and no leaderboard. Each account can open only its own records." },
];

export default function LandingPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    description: SITE.description,
    url: appUrl(),
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="mx-auto grid max-w-6xl items-center gap-10 overflow-hidden px-5 pb-16 pt-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
        <div>
          <h1 className="text-[2.75rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Grow a little every week</h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            GrowthOS brings your goals, routines, food, fitness and notes together, so you can see how your weeks add up. It is private and made for your phone.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/signup">Create a free account</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/features">See the features</Link></Button>
          </div>
        </div>
        <figure>
          <GrowthRings className="mx-auto w-full max-w-md lg:max-w-none" />
          <figcaption className="mt-2 text-center text-sm text-muted-foreground">Every ring is a week. Some days stay open, and the next ring still grows.</figcaption>
        </figure>
      </section>
      <section className="border-t bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
          <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">Built for real weeks, not perfect ones</h2>
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {RULES.map((r) => (
              <div key={r.title} className="border-t-2 border-primary pt-5">
                <h3 className="text-xl font-semibold">{r.title}</h3>
                <p className="mt-2 text-muted-foreground">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <h2 className="text-3xl font-semibold sm:text-4xl">Start with one goal</h2>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">Sign up with your name and email, then write down the first thing you want to work on.</p>
        <Button asChild size="lg" className="mt-7"><Link href="/signup">Create a free account</Link></Button>
      </section>
    </>
  );
}
