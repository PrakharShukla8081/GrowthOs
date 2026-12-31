import { Article } from "@/components/marketing/article";
import { MODULES } from "@/lib/modules";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Features",
  description: "Goals, habits, challenges, fitness, an Indian and international food diary, notes, analytics and AI planning in one private app.",
  path: "/features",
});

export default function FeaturesPage() {
  return (
    <Article title="One place for the things you want to get better at" intro="Goals, routines, food, fitness and notes work together, so one entry shows up everywhere it matters.">
      <ul className="border-t">
        {MODULES.map((m) => (
          <li key={m.name} className="grid gap-x-8 gap-y-2 border-b py-6 md:grid-cols-[16rem_1fr]">
            <h2 className="text-xl font-semibold">{m.name}</h2>
            <p className="max-w-prose text-muted-foreground">{m.text}</p>
          </li>
        ))}
      </ul>
    </Article>
  );
}
