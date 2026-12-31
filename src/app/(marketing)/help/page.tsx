import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { pageMeta } from "@/lib/seo";
import { contactEmail } from "@/lib/site";

export const metadata = pageMeta({ title: "Help", description: "Answers about GrowthOS accounts, passwords, privacy, themes and deleting your data.", path: "/help" });

const link = "font-medium text-primary underline underline-offset-4";
const QA = [
  { q: "Do I need to verify my email?", a: "No. You can use the app as soon as you sign up. Use an address you can open, because password reset links are sent there." },
  { q: "I forgot my password", a: <>Open <Link className={link} href="/forgot-password">reset your password</Link> and enter your email. The link works once and expires after an hour.</> },
  { q: "Who can see my records?", a: "Other users can't. There are no public profiles, and each account can open only its own records." },
  { q: "How do I change the colours?", a: "Use the palette button at the top of any page. When you're signed in, the choice is saved to your account." },
  { q: "Which time zone does the app use?", a: "The one in your settings. It is set from your device when you sign up, and it decides when a new day starts." },
  { q: "How are streaks counted?", a: "A day counts when you complete at least one planned task. Days with nothing planned are skipped, and today can't break a streak until it is over. A routine set to a number of times per week is counted in weeks instead." },
  { q: "What happens when I pause something?", a: "Paused days are never counted as missed. A paused challenge also gets its days back at the end." },
  { q: "Where do the calorie numbers come from?", a: "Most come from the US Department of Agriculture's public food data. A few Indian dishes that it doesn't have, such as poha, are calculated from its ingredients and labelled Recipe estimate. Photo results are labelled AI estimate. All of them are guides, not exact measurements." },
  { q: "How do I get reminders on my phone?", a: "Give a routine a reminder time, then open Settings and turn on notifications for that device. On iPhone and iPad, add GrowthOS to your home screen first." },
  { q: "Does it work offline?", a: "No. Without a connection you'll see a page that says so. Everything you saved earlier is safe." },
  { q: "Can I download my data?", a: "Yes. Settings has a full download and separate files for habits, food, weight, workouts and reports." },
  { q: "How do I delete my account?", a: "Go to Settings, then Delete account, and confirm with your password. This permanently removes your account and its records." },
];

export default function HelpPage() {
  return (
    <Article title="Help" intro="Short answers to common questions.">
      <div className="max-w-3xl border-t">
        {QA.map(({ q, a }) => (
          <details key={q} className="group border-b">
            <summary className="cursor-pointer py-4 text-lg font-medium">{q}</summary>
            <p className="max-w-prose pb-5 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
      {contactEmail() && <p className="mt-8">Still stuck? Write to <a className={link} href={`mailto:${contactEmail()}`}>{contactEmail()}</a>.</p>}
    </Article>
  );
}
