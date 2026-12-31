import type { Metadata } from "next";
import { DeleteAccountCard, NotificationForm, PasswordForm, RegionForm } from "@/components/settings/settings-forms";
import { AiSwitch } from "@/components/assistant/consent-card";
import { InstallCard, PushCard } from "@/components/pwa/device-cards";
import { ThemePanel } from "@/components/theme/theme-panel";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/states";
import { aiEnabled } from "@/server/ai/gemini";
import { env } from "@/server/env";
import { pushEnabled } from "@/server/push";
import { getNotificationPreference, getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, notifications] = await Promise.all([getProfile(user.id), getNotificationPreference(user.id)]);
  // The user's own zone is added because browsers and servers may name one differently.
  const timezones = [...new Set([profile.timezone, "UTC", ...Intl.supportedValuesOf("timeZone")])].sort();
  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-3xl space-y-4">
        <Card>
          <CardTitle>Theme</CardTitle>
          <CardDescription className="mb-5">Applies straight away and is saved to your account.</CardDescription>
          <ThemePanel persist />
        </Card>
        <RegionForm profile={profile} timezones={timezones} />
        <NotificationForm initial={notifications} />
        <PushCard publicKey={pushEnabled() ? env().VAPID_PUBLIC_KEY! : null} />
        <InstallCard />
        {aiEnabled() && (
          <Card>
            <CardTitle>AI features</CardTitle>
            <CardDescription className="mb-4">{profile.aiAllowed ? "On. Your goals, routines and weekly totals are sent to Google's Gemini when you use the assistant, and photos when you scan food." : "Off. Nothing is sent to an AI service."}</CardDescription>
            <AiSwitch allowed={profile.aiAllowed} />
          </Card>
        )}
        <Card>
          <CardTitle>Your data</CardTitle>
          <CardDescription>Download everything, or open one part in a spreadsheet.</CardDescription>
          <Button asChild className="mt-4"><a href="/api/export/all" download>Download everything (JSON)</a></Button>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[["habits", "Habits"], ["food", "Food diary"], ["weight", "Weight"], ["workouts", "Workouts"]].map(([kind, label]) => <li key={kind}><Button asChild variant="outline"><a href={`/api/export/${kind}`} download>{label} (CSV)</a></Button></li>)}
          </ul>
        </Card>
        <PasswordForm />
        <DeleteAccountCard />
      </div>
    </>
  );
}
