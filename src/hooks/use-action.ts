"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";

/** One API call from a button: runs once at a time, reports errors, then refreshes the page data. */
export function useAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  async function run(method: string, path: string, body?: unknown, success?: string): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    try {
      await api(method, path, body);
      if (success) toast.success(success);
      router.refresh();
      return true;
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { run, pending };
}
