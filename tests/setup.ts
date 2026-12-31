import "dotenv/config";

// Database tests use only TEST_DATABASE_URL, never the app's own database.
export const testUrl = process.env.TEST_DATABASE_URL ?? "";
if (testUrl && !/test/i.test(new URL(testUrl).pathname)) {
  throw new Error('TEST_DATABASE_URL must point to a database with "test" in its name.');
}
process.env.DATABASE_URL = testUrl;
process.env.APP_URL = "http://localhost:3000";
process.env.BETTER_AUTH_SECRET = "test-only-secret-test-only-secret-1234";
// A stand-in for Gemini runs on this address during the tests. No real AI call is made.
process.env.GEMINI_API_KEY = "test-key";
process.env.GEMINI_API_BASE = "http://127.0.0.1:45871";
process.env.AI_CHAT_PER_DAY = "4";
process.env.AI_SCANS_PER_DAY = "3";
process.env.AI_TOTAL_PER_DAY = "1000000";
process.env.CRON_SECRET = "test-cron-secret";
process.env.CLOUDINARY_CLOUD_NAME = "";
// Generated for these tests only.
process.env.VAPID_PUBLIC_KEY = "BC6jMPqVcC6hbs4_dMyqiQpfB_tylG9bA1Xpvb9LfBFJKlhQ7iK9rTdcT7fOYm0iVEzEcO82r2NRSuH9SKlaMEk";
process.env.VAPID_PRIVATE_KEY = "Nz3gdAFZo4tCrAhGRdfhGOShNzZAvm8VuHVDYwk3hdI";
process.env.VAPID_SUBJECT = "mailto:test@example.com";
