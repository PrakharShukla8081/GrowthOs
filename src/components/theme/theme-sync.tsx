"use client";
import { useEffect } from "react";
import { api } from "@/lib/api";
import type { Theme } from "@/lib/theme";
import { applyTheme, readLocalTheme } from "./use-theme";

/**
 * Runs once after sign-in. The theme saved in the account wins. If the account has
 * none yet, the choice made in this browser before sign-in is saved to it.
 */
export function ThemeSync({ saved }: { saved: Theme | null }) {
  const key = saved && `${saved.mode}:${saved.accent}`;
  useEffect(() => {
    const local = readLocalTheme();
    if (saved) {
      if (local?.mode !== saved.mode || local.accent !== saved.accent) applyTheme(saved);
    } else if (local) {
      void api("PUT", "/api/settings/theme", local).catch(() => undefined);
    }
    // `key` stands in for `saved`, which is a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
