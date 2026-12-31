import type { Metadata } from "next";
import Link from "next/link";
import { PhotoCard, ProfileForm } from "@/components/settings/profile-form";
import { PageHeader } from "@/components/ui/states";
import { avatarUploadEnabled } from "@/server/services/avatar";
import { weightProgress } from "@/server/services/fitness";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [profile, weight] = await Promise.all([getProfile(user.id), weightProgress(user.id)]);
  return (
    <>
      <PageHeader title="Profile" description={`Signed in as ${user.email}. Only you can see this page.`} />
      <div className="max-w-3xl space-y-4">
        <PhotoCard name={user.name} image={user.image} enabled={avatarUploadEnabled()} />
        <ProfileForm key={weight?.latest.weightKg} name={user.name} profile={profile} currentWeightKg={weight?.latest.weightKg ?? null} />
        <p className="text-sm text-muted-foreground">
          Time zone and notification choices are in <Link href="/app/settings" className="font-medium text-primary underline underline-offset-4">Settings</Link>.
        </p>
      </div>
    </>
  );
}
