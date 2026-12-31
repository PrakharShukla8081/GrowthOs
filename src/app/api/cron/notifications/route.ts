import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/server/env";
import { runNotifications } from "@/server/services/notifications";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

/**
 * Called by a scheduler every 5 minutes with the header "Authorization: Bearer CRON_SECRET".
 * Vercel's own cron sends the same header. See the README.
 */
export async function GET(req: Request) {
  const secret = env().CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(req.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await runNotifications()) });
  } catch (e) {
    console.error("[cron] notifications failed", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
