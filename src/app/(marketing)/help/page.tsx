import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { Questions } from "@/components/marketing/questions";
import { pageMeta } from "@/lib/seo";
import { contactEmail } from "@/lib/site";

export const metadata = pageMeta({ title: "Help", description: "Answers about GrowthOS accounts, passwords, privacy, themes and deleting your data.", path: "/help" });

const link = "font-medium text-primary underline underline-offset-4";
const TOPICS = [
  {
    title: "Your account",
    items: [
      { q: "Do I need to verify my email?", a: "No. You can use the app as soon as you sign up. Use an address you can open, because password reset links are sent there." },
      { q: "I forgot my password", a: <>Open <Link className={link} href="/forgot-password">reset your password</Link> and enter your email. The link works once and expires after an hour.</> },
      { q: "How do I change the colours?", a: "Use the palette button at the top of any page. When you're signed in, the choice is saved to your account." },
      { q: "Which time zone does the app use?", a: "The one in your settings. It is set from your device when you sign up, and it decides when a new day starts." },
      { q: "How do I delete my account?", a: "Go to Settings, then Delete account, and confirm with your password. This permanently removes your account and its records." },
    ],
  },
  {
    title: "Routines and streaks",
    items: [
      { q: "What should I set up first?", a: "One goal and one routine. Open the plus button, add the goal, then add a routine and link it to that goal. Add more once the first one feels normal." },
      { q: "What is the difference between a routine and a challenge?", a: "A routine carries on until you stop it. A challenge runs for a set number of days, such as 30, and then ends." },
      { q: "How are streaks counted?", a: "A day counts when you complete at least one planned task. Days with nothing planned are skipped, and today can't break a streak until it is over. A routine set to a number of times per week is counted in weeks instead." },
      { q: "What happens when I pause something?", a: "Paused days are never counted as missed. A paused challenge also gets its days back at the end." },
    ],
  },
  {
    title: "Food",
    items: [
      { q: "Where do the calorie numbers come from?", a: "Most come from the US Department of Agriculture's public food data. A few Indian dishes that it doesn't have, such as poha, are calculated from its ingredients and labelled Recipe estimate. Photo results are labelled AI estimate. All of them are guides, not exact measurements." },
      { q: "I can't find my dish", a: "Add it under My foods with a serving size and its calories. It is visible only to you, and you can use it in any meal afterwards." },
      { q: "How does a food photo work?", a: "Turn on AI features, then take or choose a photo of your plate. You'll see each food it recognised with an estimated weight. Correct anything that is wrong, then add it to your diary. Oil, ghee and sugar are hard to see in a photo, so mention them." },
    ],
  },
  {
    title: "Phone and reminders",
    items: [
      { q: "How do I add GrowthOS to my home screen?", a: "On Android, open the site in Chrome and choose Install or Add to Home screen from the menu. On iPhone, open it in Safari, tap Share, then Add to Home Screen." },
      { q: "How do I get reminders on my phone?", a: "Give a routine a reminder time, then open Settings and turn on notifications for that device. On iPhone and iPad, add GrowthOS to your home screen first." },
      { q: "Does it work offline?", a: "No. Without a connection you'll see a page that says so. Everything you saved earlier is safe." },
    ],
  },
  {
    title: "Privacy",
    items: [
      { q: "Who can see my records?", a: "Other users can't. There are no public profiles, and each account can open only its own records." },
      { q: "Can I download my data?", a: "Yes. Settings has a full download and separate files for habits, food, weight, workouts and reports." },
    ],
  },
];

export default function HelpPage() {
  return (
    <Article title="Help" intro="Short answers to common questions.">
      <div className="space-y-14">
        {TOPICS.map((t) => (
          <section key={t.title}>
            <h2 className="mb-5 text-2xl font-semibold">{t.title}</h2>
            <Questions items={t.items} />
          </section>
        ))}
      </div>
      {contactEmail() && <p className="mt-10">Still stuck? Write to <a className={link} href={`mailto:${contactEmail()}`}>{contactEmail()}</a>.</p>}
    </Article>
  );
}
