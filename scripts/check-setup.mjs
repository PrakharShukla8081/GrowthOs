/** Checks each service in .env and says what is missing. Makes one small, real Gemini request. */
import "dotenv/config";
import net from "node:net";
import pg from "pg";

// Far-away databases need longer than Node's default quarter of a second per address.
net.setDefaultAutoSelectFamilyAttemptTimeout(10_000);

const e = process.env;
const ok = (m) => console.info(`OK       ${m}`);
const off = (m) => console.info(`OFF      ${m}`);
let failed = false;
const bad = (m) => { failed = true; console.info(`PROBLEM  ${m}`); };

if (!e.DATABASE_URL) bad("DATABASE_URL is missing.");
else {
  const db = new pg.Client({ connectionString: e.DATABASE_URL, connectionTimeoutMillis: 30_000 });
  try {
    await db.connect();
    const { rows } = await db.query('SELECT count(*)::int AS n FROM "FoodItem"');
    if (rows[0].n > 0) ok(`Database, with ${rows[0].n} foods`);
    else bad("The food list is empty. Run: npm run db:seed");
  } catch (err) {
    bad(err.code === "42P01" ? "The tables are missing. Run: npm run db:deploy" : `The database can't be reached (${err.code ?? err.message}).`);
  } finally {
    await db.end().catch(() => {});
  }
}
if ((e.BETTER_AUTH_SECRET ?? "").length >= 32) ok("Login secret");
else bad("BETTER_AUTH_SECRET needs at least 32 characters. Run: npm run keys");

if (!e.GEMINI_API_KEY) off("AI assistant and food photos. Add GEMINI_API_KEY to use them.");
else {
  const model = e.GEMINI_MODEL || "gemini-3.8-flash";
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": e.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Reply with ready set to true." }] }],
        generationConfig: { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: { type: "object", properties: { ready: { type: "boolean" } }, required: ["ready"] } } } },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) ok(`Gemini, model ${model}`);
    else bad(`Gemini refused the request (HTTP ${res.status}). Check the key and GEMINI_MODEL. ${(await res.json().catch(() => null))?.error?.message ?? ""}`);
  } catch {
    bad("Gemini didn't answer.");
  }
}
if (e.VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY && /^(mailto:|https:)/.test(e.VAPID_SUBJECT ?? "")) ok("Push notification keys");
else off("Push notifications. Run: npm run keys, and set VAPID_SUBJECT.");
if (e.CRON_SECRET) ok("Reminder scheduler secret"); else off("Scheduled reminders. CRON_SECRET is missing.");
if (e.RESEND_API_KEY) ok("Password reset email"); else off("Password reset email. Needed before real users join.");
if (e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET) ok("Profile photos"); else off("Profile photos.");
process.exit(failed ? 1 : 0);
