import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token === "string" && token) return <ResetPasswordForm token={token} />;
  return (
    <>
      <h1 className="text-3xl font-semibold">This link doesn&apos;t work</h1>
      <p className="mt-3 text-muted-foreground">It has expired, was already used, or is incomplete.</p>
      <Button asChild className="mt-6"><Link href="/forgot-password">Ask for a new link</Link></Button>
    </>
  );
}
