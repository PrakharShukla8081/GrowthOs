import { Article } from "@/components/marketing/article";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "About", description: "Why GrowthOS exists: one private workspace in place of separate apps for goals, habits, food, fitness and notes.", path: "/about" });

export default function AboutPage() {
  return (
    <Article title="Your progress shouldn't live in six different apps" intro="A calorie app, a habit app, a gym log, a notes app, a planner. Each one holds a piece, and none of them shows the whole picture.">
      <div className="max-w-prose space-y-5 text-lg">
        <p>GrowthOS puts those pieces in one workspace. A goal can lead to a routine, the routine fills your calendar, and the weekly summary shows what happened.</p>
        <p>It is meant for students, working professionals, people changing careers, and anyone trying to build steadier habits.</p>
        <h2 className="pt-6 text-2xl font-semibold">Why the logo is a tree ring</h2>
        <p>A tree adds one ring at a time. Some rings are wide and some are thin, and a dry year stays part of the trunk. Weeks work the same way, which is why our logo is a set of rings that never quite close.</p>
        <h2 className="pt-6 text-2xl font-semibold">Made with Indian kitchens in mind</h2>
        <p>Many food apps make you guess which entry is closest to your dal. Here you can search for roti, idli, poha or rajma directly. Most values come from the US Department of Agriculture&apos;s public food data. For a few dishes it doesn&apos;t cover, we calculate a value from the ingredients and label it a recipe estimate.</p>
        <h2 className="pt-6 text-2xl font-semibold">What we hold to</h2>
        <p>Records are private from the start. Estimates are labelled as estimates. Suggestions from AI wait for your approval. And a difficult week never wipes out the good ones before it.</p>
        <p>GrowthOS supports general tracking and learning. It does not diagnose conditions or replace a doctor or dietitian.</p>
      </div>
    </Article>
  );
}
