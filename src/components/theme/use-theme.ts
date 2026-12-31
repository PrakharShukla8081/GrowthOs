"use client";
import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, THEME_KEY, themeSchema, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();
let current: Theme | null = null;

/** The choice saved in this browser, or null if nobody has chosen yet. */
export function readLocalTheme(): Theme | null {
  try {
    const parsed = themeSchema.safeParse(JSON.parse(localStorage.getItem(THEME_KEY) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function paint(theme: Theme) {
  const root = document.documentElement;
  root.dataset.accent = theme.accent;
  const dark = theme.mode === "dark" || (theme.mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
}

export function applyTheme(theme: Theme) {
  current = theme;
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(theme));
  } catch {
    // Storage is blocked: the theme still applies until the page is closed.
  }
  paint(theme);
  listeners.forEach((l) => l());
}

const snapshot = () => (current ??= readLocalTheme() ?? DEFAULT_THEME);

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => paint(snapshot());
  media.addEventListener("change", onSystemChange);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystemChange);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, snapshot, () => DEFAULT_THEME);
