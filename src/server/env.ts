import "server-only";
import { z } from "zod";

const blankAsMissing = (v: unknown) => (v === "" ? undefined : v);
const optional = z.preprocess(blankAsMissing, z.string().optional());

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is missing"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.preprocess(blankAsMissing, z.string().default("GrowthOS <onboarding@resend.dev>")),
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  GEMINI_API_KEY: optional,
  GEMINI_MODEL: z.preprocess(blankAsMissing, z.string().regex(/^[\w.-]+$/).default("gemini-3.8-flash")),
  /** Changed only by the tests, to talk to a stand-in server. */
  GEMINI_API_BASE: z.preprocess(blankAsMissing, z.string().default("https://generativelanguage.googleapis.com/v1beta")),
  AI_CHAT_PER_DAY: z.preprocess(blankAsMissing, z.coerce.number().int().min(0).default(30)),
  AI_SCANS_PER_DAY: z.preprocess(blankAsMissing, z.coerce.number().int().min(0).default(15)),
  /** All users together, so that one busy day can't run up the bill. */
  AI_TOTAL_PER_DAY: z.preprocess(blankAsMissing, z.coerce.number().int().min(0).default(500)),
  VAPID_PUBLIC_KEY: optional,
  VAPID_PRIVATE_KEY: optional,
  VAPID_SUBJECT: optional,
  CRON_SECRET: optional,
});

let cached: z.infer<typeof schema> | undefined;

/** Read on first use, not at import, so `next build` works without secrets. */
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Environment is not set up: ${parsed.error.issues.map((i) => i.message).join("; ")}. See .env.example.`);
  }
  return (cached = parsed.data);
}
