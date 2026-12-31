import Link from "next/link";
import { GrowthRings } from "@/components/marketing/growth-rings";
import { Phone, type Screen } from "@/components/marketing/phone";
import { PlateCounter } from "@/components/marketing/plate-counter";
import { Questions } from "@/components/marketing/questions";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";
import { SITE, appUrl } from "@/lib/site";

export const metadata = pageMeta({ title: "GrowthOS: goals, routines, food and fitness in one place", description: SITE.description, path: "/" });

const DAY: { when: string; text: string; screen: Screen }[] = [
  { when: "In the morning", text: "Open Today. It shows only what you planned for today, so there's no long list to feel guilty about.", screen: "morning" },
  { when: "After lunch", text: "Search dal, roti or idli, pick a portion and add it. Your calories and macros update straight away.", screen: "search" },
  { when: "In the evening", text: "Tick off your walk or your reading. Every tick counts toward your points and your streak.", screen: "challenge" },
  { when: "On Sunday", text: "Look back at the month. Full days get a tick, partly done days still show what you did.", screen: "calendar" },
];

const RULES = [
  { title: "Rest days aren't failures", text: "Plan the gym for Monday, Wednesday and Friday, or simply three times a week. Days you didn't plan are never marked as missed." },
  { title: "A missed day doesn't erase the good ones", text: "Your history stays as it happened. GrowthOS helps you pick up again tomorrow." },
  { title: "Life gets in the way, so you can pause", text: "Exams, travel or a fever? Pause a routine or a challenge. Paused days don't count against you." },
];

const STARTS = [
  { who: "Studying for an exam", week: ["Two hours of study, Monday to Saturday", "One mock test, every Sunday", "In bed by 11, every day"] },
  { who: "Working full time", week: ["Gym, any three days a week", "Log lunch and dinner, every day", "Read 10 pages, every night"] },
  { who: "Changing careers", week: ["One course lesson, Monday to Friday", "Speak English aloud for 20 minutes, every day", "Work on a portfolio project, Saturday"] },
];

const PRIVACY = [
  { title: "No public profiles", text: "There is no feed, no followers and no leaderboard. Other users can't open your records." },
  { title: "No ads and no tracking cookies", text: "One cookie keeps you logged in. That's all it does." },
  { title: "Take your data with you", text: "Download everything whenever you like, or just your habits, food, weight or workouts as a spreadsheet file." },
  { title: "Leave completely", text: "Delete your account in Settings, and its records are deleted with it." },
];

const QA = [
  { q: "Is it really free?", a: "Yes, during launch. Every released feature is included and you don't enter a card. If paid plans come later, they will be listed on the pricing page first." },
  { q: "Do I need to install something?", a: "No. It runs in your phone or computer browser. You can also add it to your home screen, where it opens like any other app." },
  { q: "Does it know Indian food?", a: "Yes. You can search for everyday dishes such as roti, dal, idli, dosa, poha, rajma and khichdi, in English or by many Hindi names. If a dish is missing, add it once as your own food and reuse it." },
  { q: "Do I have to use the AI?", a: "No. AI features stay off until you turn them on, and everything else works without them." },
  { q: "Can I track only one thing?", a: "Yes. Use only habits, only food or only workouts. You can start the rest whenever you want." },
];

const wrap = "mx-auto max-w-6xl px-5 py-16 lg:py-24";
const h2 = "max-w-2xl text-3xl font-semibold sm:text-4xl";
const lead = "mt-4 max-w-xl text-lg text-muted-foreground";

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

      <section className="mx-auto grid max-w-6xl items-center gap-12 overflow-hidden px-5 pb-16 pt-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
        <div>
          <h1 className="text-[2.75rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Grow a little every week</h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Your goals, routines, food, workouts and notes in one private app. Plan a week you can really live, tick off what you did, and see how the weeks add up.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/signup">Create a free account</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/features">See the features</Link></Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Free during launch. No card needed.</p>
        </div>
        <figure>
          <div className="relative grid place-items-center">
            <GrowthRings className="col-start-1 row-start-1 w-full max-w-xl scale-125 sm:scale-110" />
            <Phone screen="today" eager className="relative col-start-1 row-start-1 w-60 sm:w-72" />
          </div>
          <figcaption className="mt-8 text-center text-sm text-muted-foreground">Every ring is a week. Some days stay open, and the next ring still grows.</figcaption>
        </figure>
      </section>

      <section className="border-t bg-surface">
        <div className={wrap}>
          <h2 className={h2}>What a day looks like</h2>
          <p className={lead}>A few taps when you need it, then back to your life.</p>
          <div role="region" aria-label="Screens from a day" tabIndex={0} className="-mx-5 mt-10 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 pb-6">
            <ol className="flex w-max gap-6 lg:grid lg:w-auto lg:grid-cols-4">
              {DAY.map((d) => (
                <li key={d.when} className="flex w-[70vw] max-w-72 snap-start flex-col lg:w-auto">
                  <h3 className="text-xl font-semibold">{d.when}</h3>
                  <p className="mb-6 mt-2 text-muted-foreground">{d.text}</p>
                  <Phone screen={d.screen} className="mt-auto" />
                </li>
              ))}
            </ol>
          </div>
          <p className="text-sm text-muted-foreground">Screens from the app, with a sample account.</p>
        </div>
      </section>

      <section className={`${wrap} grid items-center gap-12 lg:grid-cols-2`}>
        <div>
          <h2 className={h2}>How much was in that thali?</h2>
          <p className={lead}>Change the plate and see. The food diary works the same way, with over 3,300 foods, cups and grams, and protein, carbs and fat.</p>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Every food says where its number comes from: USDA data, a recipe we calculated, or an AI estimate from your photo. Estimates are always labelled, and you can correct a photo result before it is saved.
          </p>
        </div>
        <PlateCounter />
      </section>

      <section className="border-t bg-surface">
        <div className={wrap}>
          <h2 className={h2}>Built for real weeks, not perfect ones</h2>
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

      <section className={wrap}>
        <h2 className={h2}>Three ways to begin</h2>
        <p className={lead}>Pick one that sounds like you and change it. Two or three routines are plenty for the first month.</p>
        <div className="mt-10 border-t">
          {STARTS.map((s) => (
            <div key={s.who} className="grid gap-x-8 gap-y-3 border-b py-7 md:grid-cols-[18rem_1fr]">
              <h3 className="text-2xl font-semibold">{s.who}</h3>
              <ul className="space-y-1.5 text-lg text-muted-foreground">{s.week.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-10 max-w-2xl rounded-card bg-primary-soft p-6 sm:p-8">
          <h3 className="text-2xl font-semibold">Not sure how to fit it in?</h3>
          <p className="mt-2">Tell the AI assistant how much time you have. It suggests a plan, you edit it, and only the parts you accept become routines. It never changes your records by itself.</p>
        </div>
      </section>

      <section className="border-t bg-surface">
        <div className={wrap}>
          <h2 className={h2}>Your records are only yours</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {PRIVACY.map((p) => (
              <div key={p.title}>
                <dt className="font-display text-xl font-semibold">{p.title}</dt>
                <dd className="mt-1.5 max-w-prose text-muted-foreground">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={wrap}>
        <h2 className={`${h2} mb-8`}>Before you sign up</h2>
        <Questions items={QA} />
      </section>

      <section className="border-t bg-surface">
        <div className={wrap}>
          <h2 className="text-4xl font-semibold sm:text-5xl">Start with one goal</h2>
          <p className={lead}>Sign up with your name and email, then write down the first thing you want to work on.</p>
          <Button asChild size="lg" className="mt-7"><Link href="/signup">Create a free account</Link></Button>
        </div>
      </section>
    </>
  );
}
