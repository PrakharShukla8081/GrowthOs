export const SITE = {
  name: "GrowthOS",
  tagline: "Personal growth operating system",
  description:
    "Keep your goals, routines, fitness, food and notes in one private workspace, built for your phone first.",
};

/** Public origin of the app, without a trailing slash. Server-side only. */
export function appUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/** Shown on the help and privacy pages when set. */
export const contactEmail = () => process.env.CONTACT_EMAIL || null;

/** Every origin that may call the API with a session cookie. */
export function trustedOrigins(): string[] {
  const vercel = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  return [...new Set([appUrl(), ...vercel.filter((h): h is string => Boolean(h)).map((h) => `https://${h}`)])];
}
