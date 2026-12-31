"use client";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { ACCENTS, ACCENT_LABELS, MODES, MODE_LABELS, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { applyTheme, useTheme } from "./use-theme";

const MODE_ICONS = { light: Sun, dark: Moon, system: Monitor };
const SWATCH = { ocean: "#1c5bc7", violet: "#6a3dcc", emerald: "#0a7552", rose: "#b9214f", amber: "#8c5200", teal: "#0b6b77" };

/** `persist` also saves the choice to the signed-in account. */
export function ThemePanel({ persist }: { persist: boolean }) {
  const theme = useTheme();

  async function choose(change: Partial<Theme>) {
    const next = { ...theme, ...change };
    applyTheme(next);
    if (!persist) return;
    try {
      await api("PUT", "/api/settings/theme", next);
    } catch (e) {
      toast.error(e instanceof ApiError ? `Theme not saved to your account. ${e.message}` : "Theme not saved to your account.");
    }
  }

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Mode</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((mode) => {
            const Icon = MODE_ICONS[mode];
            return (
              <label key={mode} className="relative cursor-pointer">
                <input type="radio" name="theme-mode" className="peer sr-only" checked={theme.mode === mode} onChange={() => choose({ mode })} />
                <span className="flex h-11 items-center justify-center gap-2 rounded-control border border-input/60 text-sm font-medium peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                  <Icon className="size-4" aria-hidden /> {MODE_LABELS[mode]}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Accent</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ACCENTS.map((accent) => {
            const on = theme.accent === accent;
            return (
              <label key={accent} className="relative cursor-pointer">
                <input type="radio" name="theme-accent" className="peer sr-only" checked={on} onChange={() => choose({ accent })} />
                <span className="flex h-11 items-center gap-2.5 rounded-control border border-input/60 px-2.5 text-sm peer-checked:border-primary peer-checked:font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                  <span className="flex size-6 items-center justify-center rounded-full text-white" style={{ background: SWATCH[accent] }}>
                    <Check className={cn("size-3.5", !on && "invisible")} aria-hidden />
                  </span>
                  {ACCENT_LABELS[accent]}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
