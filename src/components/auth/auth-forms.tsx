"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { ApiError, api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { reloadTo } from "@/lib/navigate";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from "@/lib/validation/auth";

const link = "font-medium text-primary underline underline-offset-4";
type AuthError = { status: number; message?: string } | null;

function check(error: AuthError, fallback: string) {
  if (!error) return;
  if (error.status === 429) throw new ApiError("Too many attempts. Please wait a while and try again.");
  throw new ApiError(error.status >= 500 || error.status === 0 ? "Couldn't reach GrowthOS. Please try again." : fallback);
}

export function LoginForm({ next, justReset }: { next: string; justReset: boolean }) {
  const form = useForm(loginSchema, async (values) => {
    const { error } = await authClient.signIn.email(values);
    check(error, "That email and password don't match an account.");
    reloadTo(next);
  });
  return (
    <>
      <h1 className="text-3xl font-semibold">Log in</h1>
      {justReset && <p role="status" className="mt-4 rounded-control bg-primary-soft px-3 py-2.5 text-sm text-primary">Password changed. Log in with your new one.</p>}
      <form method="post" noValidate onSubmit={form.onSubmit} className="mt-7 space-y-4">
        <FormAlert>{form.message}</FormAlert>
        <Field label="Email" name="email" error={form.errors.email}>
          {(c) => <Input {...c} type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Field label="Password" name="password" error={form.errors.password}>
          {(c) => <Input {...c} type="password" autoComplete="current-password" required />}
        </Field>
        <Button type="submit" className="w-full" loading={form.pending}>Log in</Button>
      </form>
      <p className="mt-5 text-sm"><Link href="/forgot-password" className={link}>Forgot your password?</Link></p>
      <p className="mt-3 text-sm text-muted-foreground">New here? <Link href="/signup" className={link}>Create an account</Link></p>
    </>
  );
}

export function SignupForm() {
  const form = useForm(signupSchema, async (values) => {
    const { error } = await authClient.signUp.email(values);
    check(error, "Couldn't create an account with those details. If you already have one, log in or reset your password.");
    // Best effort: the default zone stays if this fails, and Settings can change it.
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    await api("PATCH", "/api/settings/region", { timezone }).catch(() => undefined);
    reloadTo("/app");
  });
  return (
    <>
      <h1 className="text-3xl font-semibold">Create your account</h1>
      <p className="mt-2 text-muted-foreground">Free during launch. No card needed.</p>
      <form method="post" noValidate onSubmit={form.onSubmit} className="mt-7 space-y-4">
        <FormAlert>{form.message}</FormAlert>
        <Field label="Name" name="name" error={form.errors.name}>
          {(c) => <Input {...c} autoComplete="name" required maxLength={80} />}
        </Field>
        <Field label="Email" name="email" error={form.errors.email}>
          {(c) => <Input {...c} type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Field label="Password" name="password" hint="At least 8 characters" error={form.errors.password}>
          {(c) => <Input {...c} type="password" autoComplete="new-password" required minLength={8} maxLength={128} />}
        </Field>
        <Button type="submit" className="w-full" loading={form.pending}>Create account</Button>
      </form>
      <p className="mt-5 text-sm text-muted-foreground">Already have an account? <Link href="/login" className={link}>Log in</Link></p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const form = useForm(forgotPasswordSchema, async ({ email }) => {
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    check(error, "Couldn't send the link. Please try again.");
    setSent(true);
  });
  if (sent) {
    return (
      <div role="status">
        <h1 className="text-3xl font-semibold">Check your email</h1>
        <p className="mt-3 text-muted-foreground">If that address has an account, a reset link is on its way. It works once and expires in an hour. Look in spam if it doesn&apos;t arrive in a few minutes.</p>
        <p className="mt-6 text-sm"><Link href="/login" className={link}>Back to log in</Link></p>
      </div>
    );
  }
  return (
    <>
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="mt-2 text-muted-foreground">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <form method="post" noValidate onSubmit={form.onSubmit} className="mt-7 space-y-4">
        <FormAlert>{form.message}</FormAlert>
        <Field label="Email" name="email" error={form.errors.email}>
          {(c) => <Input {...c} type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Button type="submit" className="w-full" loading={form.pending}>Send reset link</Button>
      </form>
      <p className="mt-5 text-sm"><Link href="/login" className={link}>Back to log in</Link></p>
    </>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const form = useForm(resetPasswordSchema, async ({ password }) => {
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    check(error, "This link has expired or was already used. Ask for a new one.");
    reloadTo("/login?reset=1");
  });
  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      <p className="mt-2 text-muted-foreground">You&apos;ll be logged out on all your devices.</p>
      <form method="post" noValidate onSubmit={form.onSubmit} className="mt-7 space-y-4">
        <FormAlert>{form.message}</FormAlert>
        <Field label="New password" name="password" hint="At least 8 characters" error={form.errors.password}>
          {(c) => <Input {...c} type="password" autoComplete="new-password" required />}
        </Field>
        <Field label="Repeat new password" name="confirm" error={form.errors.confirm}>
          {(c) => <Input {...c} type="password" autoComplete="new-password" required />}
        </Field>
        <Button type="submit" className="w-full" loading={form.pending}>Change password</Button>
      </form>
      <p className="mt-5 text-sm"><Link href="/forgot-password" className={link}>Ask for a new link</Link></p>
    </>
  );
}
