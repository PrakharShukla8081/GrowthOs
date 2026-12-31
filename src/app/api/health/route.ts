import { NextResponse } from "next/server";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** Open after deploying to confirm that the app can reach its database. */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1 FROM "User" LIMIT 1`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[health] database check failed", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
