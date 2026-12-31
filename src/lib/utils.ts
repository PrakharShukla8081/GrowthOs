import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Only paths inside the app are allowed after login, so ?next= can't send people elsewhere. */
export const safeNext = (next: unknown) =>
  typeof next === "string" && /^\/app(\/[\w\-/]*)?$/.test(next) ? next : "/app";

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]?.toUpperCase() ?? "").join("");
