import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/server/auth";

export type SessionUser = { id: string; name: string; email: string; image: string | null };

/** The signed-in user according to the database session, or null. Once per request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
});

/** For pages under /app. Sends signed-out visitors to the login page. */
export async function requireUser(): Promise<SessionUser> {
  return (await getUser()) ?? redirect("/login");
}
