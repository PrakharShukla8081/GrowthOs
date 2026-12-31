import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCENTS } from "@/lib/theme";

const css = readFileSync("src/app/globals.css", "utf8");
const tokens = (selector: string) => {
  const body = css.split(`${selector} {`)[1]?.split("}")[0] ?? "";
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]])) as Record<string, string>;
};
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

// WCAG AA: 4.5 for text, 3 for control outlines.
describe.each(["light", "dark"])("%s mode", (mode) => {
  const base = tokens(mode === "light" ? ":root" : ".dark");
  it("has readable neutral text and visible inputs", () => {
    for (const bg of ["background", "surface", "surface-2"]) {
      expect(ratio(base.foreground!, base[bg]!)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(base["muted-foreground"]!, base[bg]!), `muted on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(base.destructive!, base.surface!)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(base.input!, base.surface!)).toBeGreaterThanOrEqual(3);
  });
  it.each(ACCENTS)("%s is readable", (accent) => {
    const t = { ...base, ...tokens(`${mode === "light" ? ":root" : ".dark"}[data-accent="${accent}"]`) };
    for (const [fg, bg] of [["primary-foreground", "primary"], ["primary", "background"], ["primary", "surface"], ["primary", "primary-soft"]] as const) {
      expect(ratio(t[fg]!, t[bg]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
