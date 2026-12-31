/** Prints fresh secrets to paste into .env (and different ones into Vercel). Nothing is saved or sent. */
import { randomBytes } from "node:crypto";
import { generateVAPIDKeys } from "web-push";

const vapid = generateVAPIDKeys();
console.info(`BETTER_AUTH_SECRET="${randomBytes(32).toString("base64")}"
CRON_SECRET="${randomBytes(32).toString("hex")}"
VAPID_PUBLIC_KEY="${vapid.publicKey}"
VAPID_PRIVATE_KEY="${vapid.privateKey}"

Set VAPID_SUBJECT to your own address, for example "mailto:you@example.com".
Changing the VAPID keys later turns off notifications on every device until people turn them on again.`);
