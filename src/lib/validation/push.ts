import { z } from "zod";

/** Push services of the major browsers. Anything else could make our server call an address of the sender's choice. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
export const isPushEndpoint = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.port === "" && !url.username && HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
};
const key = z.string().regex(/^[\w-]+=*$/).max(200);
export const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint, "This browser's push service isn't supported"),
  keys: z.object({ p256dh: key, auth: key }),
});
export const unsubscribeSchema = z.strictObject({ endpoint: z.string().max(1000) });
export type SubscriptionInput = z.output<typeof subscriptionSchema>;
