import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/auth-forms";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage() {
  if (await getUser()) redirect("/app");
  return <SignupForm />;
}
