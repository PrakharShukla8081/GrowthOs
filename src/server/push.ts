import "server-only";
import { WebPushError, sendNotification } from "web-push";
import { env } from "@/server/env";

export const pushEnabled = () => {
  const e = env();
  return Boolean(e.VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY && e.VAPID_SUBJECT);
};
export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; href: string; tag: string };
/** gone: the browser has unsubscribed, so the address should be forgotten. */
export type PushResult = "sent" | "gone" | "failed";

/** The payload is encrypted for the one browser it is going to. */
export async function sendPush(target: PushTarget, message: PushMessage): Promise<PushResult> {
  const e = env();
  try {
    await sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, JSON.stringify(message), {
      TTL: 3600, timeout: 10_000, urgency: "normal",
      vapidDetails: { subject: e.VAPID_SUBJECT!, publicKey: e.VAPID_PUBLIC_KEY!, privateKey: e.VAPID_PRIVATE_KEY! },
    });
    return "sent";
  } catch (err) {
    const status = err instanceof WebPushError ? err.statusCode : 0;
    if (status === 404 || status === 410) return "gone";
    console.error(`[push] delivery failed (HTTP ${status || "no answer"}) at ${new URL(target.endpoint).hostname}`);
    return "failed";
  }
}
