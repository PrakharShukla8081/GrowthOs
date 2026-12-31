import type { Metadata } from "next";
import { Article } from "@/components/marketing/article";

// Not indexed until a lawyer has reviewed it.
export const metadata: Metadata = { title: "Terms of use (draft)", robots: { index: false } };

const POINTS = [
  { h: "Using GrowthOS", p: "Keep your password private, and use the app only for your own records. Don't try to reach other people's data or disrupt the service." },
  { h: "Your content", p: "What you write and record stays yours. You let us store and process it so that the app can work for you." },
  { h: "Not medical advice", p: "Calories, macros, plans and summaries are for general tracking. They can be wrong. Talk to a doctor or dietitian about health conditions, pregnancy, injuries or strict diets." },
  { h: "AI features", p: "AI answers and photo estimates can be inaccurate. Check them before you rely on them." },
  { h: "Availability", p: "GrowthOS is offered as it is. Features may change, and the service may sometimes be unavailable. Download your data from time to time if it matters to you." },
];
export default function TermsPage() {
  return (
    <Article title="Terms of use" intro="Draft. A placeholder to be completed and reviewed by a lawyer before a public launch.">
      <div className="max-w-prose space-y-8">{POINTS.map((s) => <section key={s.h}><h2 className="text-2xl font-semibold">{s.h}</h2><p className="mt-2">{s.p}</p></section>)}</div>
    </Article>
  );
}
