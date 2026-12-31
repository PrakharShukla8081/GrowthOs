import { auth } from "@/server/auth";
import { db } from "@/server/db";

export const ORIGIN = "http://localhost:3000";
export type Who = { id: string; cookie: string };
type Handler = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;

export function send(handler: unknown, who: Who | null, { body, params = {}, method = "POST", url = "/api" }: { body?: unknown; params?: object; method?: string; url?: string } = {}) {
  const form = body instanceof FormData;
  const headers: Record<string, string> = { cookie: who?.cookie ?? "", origin: ORIGIN };
  if (form) headers["content-length"] = "1000";
  const req = new Request(ORIGIN + url, { method, headers, body: form ? body : body === undefined ? undefined : JSON.stringify(body) });
  return (handler as Handler)(req, { params: Promise.resolve(params) as Promise<never> });
}
export async function call<T = { id: string }>(handler: unknown, who: Who | null, options: Parameters<typeof send>[2] = {}) {
  const res = await send(handler, who, options);
  const json = (await res.json()) as { data: T; error?: { message: string; fields?: Record<string, string> } };
  return { status: res.status, data: json.data, error: json.error };
}
export async function signUp(name: string, domain: string): Promise<Who> {
  const res = await auth().handler(
    new Request(`${ORIGIN}/api/auth/sign-up/email`, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" }, body: JSON.stringify({ name, email: `${name}@${domain}`, password: "correct horse battery" }) }),
  );
  const { user } = (await res.json()) as { user: { id: string } };
  return { id: user.id, cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
export const removeUsers = (domain: string) => db.user.deleteMany({ where: { email: { endsWith: `@${domain}` } } });
