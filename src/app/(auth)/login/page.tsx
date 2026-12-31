import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/auth-forms";
import { safeNext } from "@/lib/utils";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, reset } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  return <LoginForm next={safeNext(next)} justReset={reset === "1"} />;
}
