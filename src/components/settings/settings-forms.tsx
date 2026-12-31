"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { Switch } from "@/components/ui/switch";
import { useForm } from "@/hooks/use-form";
import { ApiError, api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { toMinute, toTime } from "@/lib/format";
import { reloadTo } from "@/lib/navigate";
import { changePasswordSchema } from "@/lib/validation/auth";
import { LANGUAGES, TONES, notificationSchema, regionSchema, type NotificationInput } from "@/lib/validation/profile";
import type { Profile } from "@/server/services/profile";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function RegionForm({ profile, timezones }: { profile: Profile; timezones: string[] }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(regionSchema, async (values) => {
    await api("PATCH", "/api/settings/region", values);
    toast.success("Region saved");
    router.refresh();
  });
  return (
    <Card>
      <CardTitle>Region</CardTitle>
      <CardDescription>Your time zone decides when a new day starts.</CardDescription>
      <form noValidate onSubmit={onSubmit} className="mt-5 space-y-4">
        <FormAlert>{message}</FormAlert>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Time zone" name="timezone" error={errors.timezone}>
            {(c) => <Select {...c} defaultValue={profile.timezone}>{timezones.map((t) => <option key={t} value={t}>{t.replaceAll("_", " ")}</option>)}</Select>}
          </Field>
          <Field label="Week starts on" name="weekStartsOn" error={errors.weekStartsOn}>
            {(c) => <Select {...c} defaultValue={profile.weekStartsOn}>{WEEKDAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</Select>}
          </Field>
          <Field label="Preferred language" name="language" hint="The app is in English for now." error={errors.language}>
            {(c) => <Select {...c} defaultValue={profile.language}>{Object.entries(LANGUAGES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
          </Field>
        </div>
        <Button type="submit" loading={pending}>Save region</Button>
      </form>
    </Card>
  );
}

const TYPES = [
  ["upcomingTask", "Upcoming tasks"],
  ["missedTask", "Missed tasks"],
  ["dailySummary", "Daily summary"],
  ["weeklySummary", "Weekly summary"],
  ["challenge", "Challenge reminders"],
] as const;

export function NotificationForm({ initial }: { initial: NotificationInput }) {
  const [prefs, setPrefs] = useState(initial);
  const { onSubmit, errors, message, pending } = useForm(notificationSchema, async (values) => {
    await api("PUT", "/api/settings/notifications", values);
    toast.success("Notification choices saved");
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    const data = new FormData(e.currentTarget);
    return onSubmit(e, { ...prefs, quietStartMinute: toMinute(data.get("quietStartMinute")), quietEndMinute: toMinute(data.get("quietEndMinute")), summaryMinute: toMinute(data.get("summaryMinute")) });
  }
  const row = (key: "enabled" | (typeof TYPES)[number][0], label: string, disabled = false) => (
    <div key={key} className="flex min-h-13 items-center justify-between gap-4">
      <label htmlFor={`n-${key}`} className="text-sm font-medium">{label}</label>
      <Switch id={`n-${key}`} disabled={disabled} checked={prefs[key]} onCheckedChange={(on) => setPrefs((p) => ({ ...p, [key]: on }))} />
    </div>
  );
  return (
    <Card>
      <CardTitle>Notifications</CardTitle>
      <CardDescription>What to hear about, how it sounds, and when to stay quiet. Times follow your time zone.</CardDescription>
      <form noValidate onSubmit={submit} className="mt-3">
        <FormAlert>{message}</FormAlert>
        <div className="divide-y">
          {row("enabled", "Allow notifications")}
          {TYPES.map(([key, label]) => row(key, label, !prefs.enabled))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Tone" name="tone">
            {(c) => <Select {...c} value={prefs.tone} onChange={(e) => setPrefs((p) => ({ ...p, tone: e.target.value as NotificationInput["tone"] }))}>{Object.entries(TONES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
          </Field>
          <Field label="Daily summary at" name="summaryMinute" error={errors.summaryMinute}>{(c) => <Input {...c} type="time" defaultValue={toTime(initial.summaryMinute)} />}</Field>
          <Field label="Quiet from" name="quietStartMinute" optional error={errors.quietStartMinute}>{(c) => <Input {...c} type="time" defaultValue={toTime(initial.quietStartMinute)} />}</Field>
          <Field label="Quiet until" name="quietEndMinute" optional error={errors.quietEndMinute}>{(c) => <Input {...c} type="time" defaultValue={toTime(initial.quietEndMinute)} />}</Field>
        </div>
        <Button type="submit" className="mt-5" loading={pending}>Save notifications</Button>
      </form>
    </Card>
  );
}

const tooMany = (status: number) => (status === 429 ? "Too many attempts. Please wait a while and try again." : null);

export function PasswordForm() {
  const { onSubmit, errors, message, pending } = useForm(changePasswordSchema, async ({ current, password }, form) => {
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: password, revokeOtherSessions: true });
    if (error) {
      if (error.status === 400) throw new ApiError("", { current: "That isn't your current password" });
      throw new ApiError(tooMany(error.status) ?? "Couldn't change the password. Please try again.");
    }
    form.reset();
    toast.success("Password changed. Your other devices were logged out.");
  });
  return (
    <Card>
      <CardTitle>Password</CardTitle>
      <form noValidate method="post" onSubmit={onSubmit} className="mt-4 space-y-4">
        <FormAlert>{message}</FormAlert>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password" name="current" error={errors.current}>{(c) => <Input {...c} type="password" autoComplete="current-password" />}</Field>
          <Field label="New password" name="password" hint="At least 8 characters" error={errors.password}>{(c) => <Input {...c} type="password" autoComplete="new-password" />}</Field>
          <Field label="Repeat new password" name="confirm" error={errors.confirm}>{(c) => <Input {...c} type="password" autoComplete="new-password" />}</Field>
        </div>
        <Button type="submit" loading={pending}>Change password</Button>
      </form>
    </Card>
  );
}

export function DeleteAccountCard() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function remove(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    if (!password) return setError("Enter your password to confirm");
    setPending(true);
    setError("");
    const { error: failed } = await authClient.deleteUser({ password });
    if (!failed) return reloadTo("/");
    setPending(false);
    setError(tooMany(failed.status) ?? (failed.status === 400 ? "That isn't your password" : "Couldn't delete the account. Please try again."));
  }
  return (
    <Card>
      <CardTitle>Delete account</CardTitle>
      <CardDescription>Permanently removes your account, goals and every other record in it.</CardDescription>
      <Dialog onOpenChange={() => setError("")}>
        <DialogTrigger asChild><Button variant="outline" className="mt-4 text-destructive">Delete account</Button></DialogTrigger>
        <DialogContent title="Delete your account?" description="Everything you've saved will be removed now. This can't be undone.">
          <form noValidate method="post" onSubmit={remove} className="space-y-5">
            <Field label="Your password" name="password" error={error}>{(c) => <Input {...c} type="password" autoComplete="current-password" />}</Field>
            <div className="flex justify-end gap-2">
              <DialogClose asChild><Button variant="ghost">Keep account</Button></DialogClose>
              <Button type="submit" variant="destructive" loading={pending}>Delete account</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
