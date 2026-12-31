"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/api";

/** Clears the number on the bell. The dots stay until the next visit, so it is clear what was new. */
export function MarkRead() {
  const router = useRouter();
  useEffect(() => () => router.refresh(), [router]);
  useEffect(() => void api("PUT", "/api/notifications").catch(() => undefined), []);
  return null;
}
