"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { ApiError, api } from "@/lib/api";
import { FITNESS_PREFERENCES, profileSchema } from "@/lib/validation/profile";
import type { Profile } from "@/server/services/profile";

export function PhotoCard({ name, image, enabled }: { name: string; image: string | null; enabled: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function send(method: "POST" | "DELETE", file?: File) {
    if (file && file.size > 2 * 1024 * 1024) return void toast.error("Choose a photo smaller than 2 MB.");
    setBusy(true);
    try {
      const body = file ? new FormData() : undefined;
      body?.set("file", file!);
      await api(method, "/api/profile/avatar", body);
      toast.success(file ? "Photo updated" : "Photo removed");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Couldn't update the photo. Please try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <Card className="flex flex-wrap items-center gap-5">
      <Avatar name={name} image={image} size={72} />
      <div className="min-w-0 flex-1">
        <CardTitle>Photo</CardTitle>
        <CardDescription>{enabled ? "JPG, PNG or WebP, up to 2 MB." : "Photo upload isn't set up yet, so your initials are shown."}</CardDescription>
      </div>
      {enabled && (
        <div className="flex gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Choose a photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) void send("POST", f); }} />
          <Button variant="outline" loading={busy} onClick={() => input.current?.click()}>Change photo</Button>
          {image && <Button variant="ghost" disabled={busy} onClick={() => void send("DELETE")}>Remove</Button>}
        </div>
      )}
    </Card>
  );
}

export function ProfileForm({ name, profile, currentWeightKg }: { name: string; profile: Profile; currentWeightKg: number | null }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(profileSchema, async (values) => {
    await api("PUT", "/api/profile", values);
    toast.success("Profile saved");
    router.refresh();
  });
  return (
    <Card>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          const raw = String(new FormData(e.currentTarget).get("interests") ?? "");
          return onSubmit(e, { fitnessPreferences: new FormData(e.currentTarget).getAll("fitnessPreferences"), interests: [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))] });
        }}
      >
        <FormAlert>{message}</FormAlert>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" name="name" error={errors.name}>{(c) => <Input {...c} defaultValue={name} autoComplete="name" maxLength={80} required />}</Field>
          <Field label="Username" name="username" optional error={errors.username}>{(c) => <Input {...c} defaultValue={profile.username ?? ""} autoCapitalize="none" maxLength={30} />}</Field>
          <Field label="Date of birth" name="dateOfBirth" optional error={errors.dateOfBirth}>{(c) => <Input {...c} type="date" defaultValue={profile.dateOfBirth ?? ""} />}</Field>
          <Field label="Height in cm" name="heightCm" optional error={errors.heightCm}>{(c) => <Input {...c} type="number" step="0.1" inputMode="decimal" defaultValue={profile.heightCm ?? ""} />}</Field>
          <Field label="Current weight in kg" name="currentWeightKg" optional hint="A new number is added to your weight history as today's entry." error={errors.currentWeightKg}>{(c) => <Input {...c} type="number" step="0.1" inputMode="decimal" defaultValue={currentWeightKg ?? ""} />}</Field>
          <Field label="Target weight in kg" name="targetWeightKg" optional error={errors.targetWeightKg}>{(c) => <Input {...c} type="number" step="0.1" inputMode="decimal" defaultValue={profile.targetWeightKg ?? ""} />}</Field>
          <Field label="Daily calorie target in kcal" name="dailyCalorieTarget" optional hint="Your own number, not medical advice." error={errors.dailyCalorieTarget}>{(c) => <Input {...c} type="number" inputMode="numeric" defaultValue={profile.dailyCalorieTarget ?? ""} />}</Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">How you like to move <span className="font-normal text-muted-foreground">(optional)</span></legend>
          <div className="flex flex-wrap gap-2">
            {FITNESS_PREFERENCES.map((p) => (
              <label key={p} className="cursor-pointer">
                <input type="checkbox" name="fitnessPreferences" value={p} defaultChecked={(profile.fitnessPreferences as string[]).includes(p)} className="peer sr-only" />
                <span className="flex h-11 items-center rounded-control border border-input/60 px-3.5 text-sm peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:font-medium peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary md:h-10">{p}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Interests" name="interests" optional hint="Separate them with commas, for example: running, English, React" error={errors.interests ?? Object.entries(errors).find(([k]) => k.startsWith("interests."))?.[1]}>
          {(c) => <Input {...c} defaultValue={profile.interests.join(", ")} />}
        </Field>
        <Button type="submit" loading={pending}>Save profile</Button>
      </form>
    </Card>
  );
}
