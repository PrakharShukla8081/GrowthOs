import type { Metadata } from "next";
import { Article } from "@/components/marketing/article";
import { contactEmail } from "@/lib/site";

// Not indexed until a lawyer has reviewed it. Then remove `robots` and the note, and add the page to sitemap.ts.
export const metadata: Metadata = { title: "Privacy policy (draft)", robots: { index: false } };

const SECTIONS: { h: string; p: string[] }[] = [
  { h: "What we store", p: ["Your name, email and an encrypted form of your password. The details you add to your profile. The goals, routines, challenges, food, weight, workouts, sleep, water and notes you record. Your settings, and the messages you write to the AI assistant.", "For security we also store the IP address and browser type of each login while that session lasts."] },
  { h: "What we use it for", p: ["Only to run GrowthOS for you. We don't sell your data or show ads."] },
  { h: "Who else handles it", p: ["Our hosting and database providers store it for us. If you turn on AI features, Google's Gemini receives what is listed on the consent screen. If you turn on notifications, your browser's push service delivers them in encrypted form. If you upload a profile photo, Cloudinary stores it. If you reset your password, Resend delivers the email."] },
  { h: "Food photos", p: ["A photo you scan is sent to Google for the estimate. GrowthOS doesn't store it."] },
  { h: "Cookies", p: ["One cookie keeps you logged in. Your theme is remembered in your browser. We don't use tracking cookies."] },
  { h: "How long we keep it", p: ["Until you delete it. Notifications are removed after 90 days. Deleting your account removes its records straight away. Copies in database backups disappear when those backups expire."] },
  { h: "Your choices", p: ["In Settings you can download all your data, turn off AI features, and delete your account."] },
];
export default function PrivacyPage() {
  const email = contactEmail();
  return (
    <Article title="Privacy policy" intro="Draft. This describes how the app works today, but it still needs review by a lawyer before a public launch.">
      <div className="max-w-prose space-y-8">
        {SECTIONS.map((s) => <section key={s.h}><h2 className="text-2xl font-semibold">{s.h}</h2>{s.p.map((p) => <p key={p} className="mt-2">{p}</p>)}</section>)}
        {email && <section><h2 className="text-2xl font-semibold">Contact</h2><p className="mt-2">Write to <a className="font-medium text-primary underline underline-offset-4" href={`mailto:${email}`}>{email}</a>.</p></section>}
      </div>
    </Article>
  );
}
