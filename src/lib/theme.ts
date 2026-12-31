import { z } from "zod";

export const MODES = ["light", "dark", "system"] as const;
export const ACCENTS = ["ocean", "violet", "emerald", "rose", "amber", "teal"] as const;
export type Mode = (typeof MODES)[number];
export type Accent = (typeof ACCENTS)[number];
export type Theme = { mode: Mode; accent: Accent };

export const ACCENT_LABELS: Record<Accent, string> = {
  ocean: "Ocean blue",
  violet: "Violet",
  emerald: "Emerald",
  rose: "Rose",
  amber: "Amber",
  teal: "Teal",
};
export const MODE_LABELS: Record<Mode, string> = { light: "Light", dark: "Dark", system: "System" };

export const DEFAULT_THEME: Theme = { mode: "system", accent: "emerald" };
export const THEME_KEY = "growthos-theme";
export const themeSchema = z.strictObject({ mode: z.enum(MODES), accent: z.enum(ACCENTS) });

/**
 * Runs in <head> before the first paint, so there is no flash of the wrong theme.
 * Only this display choice is kept in localStorage. The saved copy is in the database.
 */
export const THEME_SCRIPT = `(function(){var t={};try{t=JSON.parse(localStorage.getItem("${THEME_KEY}")||"{}")}catch(e){}
var d=document.documentElement,a=${JSON.stringify(ACCENTS)};
d.dataset.accent=a.indexOf(t.accent)>-1?t.accent:"${DEFAULT_THEME.accent}";
d.classList.toggle("dark",t.mode==="dark"||(t.mode!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))})()`;
